import { Injectable, Logger } from '@nestjs/common';
import { google, calendar_v3, auth } from 'googleapis';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GoogleCredential } from '../../domain/google-credential.entity';
import { AgendaEvent } from '../../domain/agenda-event.entity';

@Injectable()
export class GoogleCalendarService {
  private readonly logger = new Logger(GoogleCalendarService.name);
  private oauth2Client: auth.OAuth2Client;

  constructor(
    @InjectRepository(GoogleCredential)
    private credentialRepo: Repository<GoogleCredential>,
  ) {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI || 'http://localhost:8000/api/v1/agenda/google/callback',
    );
  }

  // Gera URL de autorização OAuth2
  getAuthUrl(userId: string): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar'],
      state: userId, // Para identificar o usuário no callback
      prompt: 'consent',
    });
  }

  // Troca o código pelo token
  async handleCallback(code: string, userId: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);

    // Pega o email do usuário Google
    const oauth2 = google.oauth2({ version: 'v2', auth: this.oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    // Salva/atualiza credenciais
    let credential = await this.credentialRepo.findOne({ where: { userId } });
    if (!credential) {
      credential = this.credentialRepo.create({ userId });
    }
    credential.accessToken = tokens.access_token;
    credential.refreshToken = tokens.refresh_token || credential.refreshToken;
    credential.tokenExpiry = new Date(tokens.expiry_date || Date.now() + 3600000);
    credential.googleEmail = userInfo.data.email;
    credential.active = true;

    await this.credentialRepo.save(credential);
    return credential;
  }

  // Obtém cliente autenticado (com refresh automático)
  private async getAuthenticatedClient(userId: string): Promise<auth.OAuth2Client> {
    const credential = await this.credentialRepo.findOne({
      where: { userId, active: true },
    });
    if (!credential) throw new Error('Google Calendar não conectado para este usuário');

    this.oauth2Client.setCredentials({
      access_token: credential.accessToken,
      refresh_token: credential.refreshToken,
    });

    // Refresh automático se expirado
    if (new Date() >= credential.tokenExpiry) {
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      credential.accessToken = credentials.access_token;
      credential.tokenExpiry = new Date(credentials.expiry_date || Date.now() + 3600000);
      await this.credentialRepo.save(credential);
    }

    return this.oauth2Client;
  }

  // Cria evento no Google Calendar
  async createEvent(userId: string, event: AgendaEvent): Promise<string> {
    const auth = await this.getAuthenticatedClient(userId);
    const calendar = google.calendar({ version: 'v3', auth });

    const googleEvent: calendar_v3.Schema$Event = {
      summary: event.title,
      description: event.description || `Tipo: ${event.type}\nStatus: ${event.status}`,
      start: {
        dateTime: event.allDay ? undefined : event.startDate.toISOString(),
        date: event.allDay ? event.startDate.toISOString().split('T')[0] : undefined,
        timeZone: 'America/Sao_Paulo',
      },
      end: {
        dateTime: event.allDay ? undefined : event.endDate.toISOString(),
        date: event.allDay ? event.endDate.toISOString().split('T')[0] : undefined,
        timeZone: 'America/Sao_Paulo',
      },
      location: event.location,
      conferenceData: event.meetingLink ? {
        createRequest: { requestId: event.id },
      } : undefined,
      reminders: event.reminderMinutes ? {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: event.reminderMinutes }],
      } : undefined,
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: googleEvent,
      conferenceDataVersion: 1,
    });

    return response.data.id;
  }

  // Atualiza evento no Google
  async updateEvent(userId: string, googleEventId: string, event: AgendaEvent): Promise<void> {
    const auth = await this.getAuthenticatedClient(userId);
    const calendar = google.calendar({ version: 'v3', auth });

    await calendar.events.update({
      calendarId: 'primary',
      eventId: googleEventId,
      requestBody: {
        summary: event.title,
        description: event.description,
        start: { dateTime: event.startDate.toISOString(), timeZone: 'America/Sao_Paulo' },
        end: { dateTime: event.endDate.toISOString(), timeZone: 'America/Sao_Paulo' },
        location: event.location,
      },
    });
  }

  // Deleta evento no Google
  async deleteEvent(userId: string, googleEventId: string): Promise<void> {
    const auth = await this.getAuthenticatedClient(userId);
    const calendar = google.calendar({ version: 'v3', auth });
    await calendar.events.delete({ calendarId: 'primary', eventId: googleEventId });
  }

  // Lista eventos do Google (para sync)
  async listEvents(userId: string, startDate: Date, endDate: Date) {
    const auth = await this.getAuthenticatedClient(userId);
    const calendar = google.calendar({ version: 'v3', auth });

    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: startDate.toISOString(),
      timeMax: endDate.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });

    return response.data.items;
  }

  // Desconecta Google
  async disconnect(userId: string) {
    await this.credentialRepo.update({ userId }, { active: false });
  }

  // Verifica se está conectado
  async isConnected(userId: string): Promise<boolean> {
    const credential = await this.credentialRepo.findOne({
      where: { userId, active: true },
    });
    return !!credential;
  }
}