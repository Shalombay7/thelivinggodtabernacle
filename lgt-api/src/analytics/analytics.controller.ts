import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { createHash } from 'crypto';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';

type TrackPayload = {
  pagePath?: unknown;
  visitorId?: unknown;
  sessionId?: unknown;
  referrer?: unknown;
  campaignSource?: unknown;
  campaignMedium?: unknown;
  campaignName?: unknown;
};

let lastPresenceCleanupAt = 0;

function boundedString(value: unknown, max: number) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().replace(/[\u0000-\u001f\u007f]/g, ' ');
  return normalized ? normalized.slice(0, max) : null;
}

function hashIdentifier(value: unknown) {
  const identifier = boundedString(value, 128);
  return identifier ? createHash('sha256').update(identifier).digest('hex') : null;
}

function getSearchEngine(host: string) {
  if (/(^|\.)google\./i.test(host)) return 'Google Search';
  if (/(^|\.)bing\.com$/i.test(host)) return 'Bing Search';
  if (/(^|\.)search\.yahoo\./i.test(host) || /(^|\.)yahoo\./i.test(host)) return 'Yahoo Search';
  if (/(^|\.)duckduckgo\.com$/i.test(host)) return 'DuckDuckGo';
  if (/(^|\.)ecosia\.org$/i.test(host)) return 'Ecosia';
  return null;
}

function sourceLabel(host: string | null, campaignSource: string | null, hasReferrer: boolean) {
  if (campaignSource) return campaignSource;
  if (!hasReferrer || !host) return 'Direct';
  const search = getSearchEngine(host);
  if (search) return search;
  if (/(^|\.)facebook\.com$|(^|\.)fb\.com$/i.test(host)) return 'Facebook';
  if (/(^|\.)instagram\.com$/i.test(host)) return 'Instagram';
  if (/(^|\.)whatsapp\.com$|(^|\.)wa\.me$/i.test(host)) return 'WhatsApp';
  if (/(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(host)) return 'YouTube';
  if (/(^|\.)tiktok\.com$/i.test(host)) return 'TikTok';
  if (/(^|\.)tabinago\.com$/i.test(host)) return 'Tabinago';
  return host.replace(/^www\./i, '').slice(0, 120);
}

function searchKeyword(referrer: URL | null, host: string | null) {
  if (!referrer || !host || !getSearchEngine(host)) return null;
  for (const key of ['q', 'query', 'p', 'text']) {
    const value = boundedString(referrer.searchParams.get(key), 255);
    if (value) return value;
  }
  return null;
}

function requestLocation(request: Request) {
  const country = boundedString(
    request.header('cf-ipcountry') ?? request.header('x-vercel-ip-country') ?? request.header('x-country-code'),
    8,
  );
  const rawCity = request.header('cf-ipcity') ?? request.header('x-vercel-ip-city');
  let city = boundedString(rawCity, 120);
  if (city) {
    try { city = decodeURIComponent(city); } catch { /* Keep the provider value as supplied. */ }
  }
  return {
    countryCode: country && country.toUpperCase() !== 'XX' ? country.toUpperCase() : null,
    city,
  };
}

function deviceType(userAgent: string) {
  if (/bot|crawler|spider|headless|preview/i.test(userAgent)) return 'bot';
  if (/ipad|tablet|kindle|silk/i.test(userAgent)) return 'tablet';
  if (/mobile|iphone|ipod|android/i.test(userAgent)) return 'mobile';
  return 'desktop';
}

@Controller('analytics')
export class PublicAnalyticsController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('track')
  @HttpCode(HttpStatus.NO_CONTENT)
  async track(@Body() body: TrackPayload, @Req() request: Request) {
    const pagePath = boundedString(body?.pagePath, 500);
    if (!pagePath || !pagePath.startsWith('/') || pagePath.startsWith('//')) {
      throw new BadRequestException('A local page path is required.');
    }
    if (pagePath.startsWith('/api/') || pagePath === '/dashboard' || pagePath.startsWith('/dashboard/')) return;

    const referrerValue = boundedString(body.referrer, 2048);
    let referrer: URL | null = null;
    if (referrerValue) {
      try { referrer = new URL(referrerValue); } catch { /* Ignore invalid referrer values. */ }
    }
    const referrerHost = referrer?.hostname.toLowerCase().replace(/^www\./i, '').slice(0, 255) ?? null;
    const campaignSource = boundedString(body.campaignSource, 120);
    const location = requestLocation(request);
    const userAgent = request.header('user-agent') ?? '';
    const device = deviceType(userAgent);
    if (device === 'bot') return;

    await this.prisma.analyticsEvent.create({
      data: {
        visitorHash: hashIdentifier(body.visitorId),
        sessionHash: hashIdentifier(body.sessionId),
        pagePath,
        source: sourceLabel(referrerHost, campaignSource, Boolean(referrer)),
        referrerHost,
        campaignSource,
        campaignMedium: boundedString(body.campaignMedium, 120),
        campaignName: boundedString(body.campaignName, 160),
        searchTerm: searchKeyword(referrer, referrerHost),
        countryCode: location.countryCode,
        city: location.city,
        deviceType: device,
      },
    });
  }

  @Post('presence')
  @HttpCode(HttpStatus.NO_CONTENT)
  async presence(@Body() body: TrackPayload, @Req() request: Request) {
    const pagePath = boundedString(body?.pagePath, 500);
    const visitorHash = hashIdentifier(body?.visitorId);
    const sessionHash = hashIdentifier(body?.sessionId);
    if (!pagePath || !pagePath.startsWith('/') || pagePath.startsWith('//') ||
      pagePath.startsWith('/api/') || pagePath.startsWith('/dashboard') || !visitorHash || !sessionHash) return;
    if (deviceType(request.header('user-agent') ?? '') === 'bot') return;

    await this.prisma.$executeRaw`
      INSERT INTO ActiveVisitor (sessionHash, visitorHash, pagePath, lastSeen)
      VALUES (${sessionHash}, ${visitorHash}, ${pagePath}, NOW())
      ON DUPLICATE KEY UPDATE visitorHash = VALUES(visitorHash), pagePath = VALUES(pagePath), lastSeen = NOW()
    `;
    if (Date.now() - lastPresenceCleanupAt > 60 * 60 * 1000) {
      lastPresenceCleanupAt = Date.now();
      await this.prisma.$executeRaw`DELETE FROM ActiveVisitor WHERE lastSeen < NOW() - INTERVAL 1 DAY`;
    }
  }
}

@Controller('admin')
export class AdminAnalyticsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('analytics/online')
  async online() {
    const cutoff = new Date(Date.now() - 5 * 60 * 1000);
    const [row] = await this.prisma.$queryRaw<Array<{ visitors: bigint; sessions: bigint }>>`
      SELECT COUNT(DISTINCT visitorHash) AS visitors, COUNT(*) AS sessions
      FROM ActiveVisitor
      WHERE lastSeen >= ${cutoff}
    `;
    return { visitors: Number(row?.visitors ?? 0), sessions: Number(row?.sessions ?? 0), asOf: new Date().toISOString() };
  }

  @Get('analytics')
  async report(@Query('days') rawDays: string | undefined) {
    const days = rawDays === undefined ? 30 : Number(rawDays);
    if (![7, 30, 90].includes(days)) throw new BadRequestException('Choose a report period of 7, 30, or 90 days.');
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const where = { createdAt: { gte: since } };
    const [
      pageViews,
      uniqueVisitors,
      sessions,
      sources,
      referrers,
      campaigns,
      countries,
      locations,
      searchTerms,
      pages,
      devices,
      dailyRows,
    ] = await Promise.all([
      this.prisma.analyticsEvent.count({ where }),
      this.prisma.analyticsEvent.findMany({ where: { ...where, visitorHash: { not: null } }, distinct: ['visitorHash'], select: { visitorHash: true } }),
      this.prisma.analyticsEvent.findMany({ where: { ...where, sessionHash: { not: null } }, distinct: ['sessionHash'], select: { sessionHash: true } }),
      this.prisma.analyticsEvent.groupBy({ by: ['source'], where, _count: { _all: true }, orderBy: { _count: { source: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['referrerHost'], where: { ...where, referrerHost: { not: null } }, _count: { _all: true }, orderBy: { _count: { referrerHost: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['campaignSource', 'campaignMedium', 'campaignName'], where: { ...where, OR: [{ campaignSource: { not: null } }, { campaignName: { not: null } }] }, _count: { _all: true }, orderBy: { _count: { campaignSource: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['countryCode'], where: { ...where, countryCode: { not: null } }, _count: { _all: true }, orderBy: { _count: { countryCode: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['countryCode', 'city'], where: { ...where, city: { not: null } }, _count: { _all: true }, orderBy: { _count: { city: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['searchTerm'], where: { ...where, searchTerm: { not: null } }, _count: { _all: true }, orderBy: { _count: { searchTerm: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['pagePath'], where, _count: { _all: true }, orderBy: { _count: { pagePath: 'desc' } }, take: 12 }),
      this.prisma.analyticsEvent.groupBy({ by: ['deviceType'], where, _count: { _all: true }, orderBy: { _count: { deviceType: 'desc' } }, take: 6 }),
      this.prisma.$queryRaw<Array<{ day: Date | string; views: bigint }>>`
        SELECT DATE(createdAt) AS day, COUNT(*) AS views
        FROM AnalyticsEvent
        WHERE createdAt >= ${since}
        GROUP BY DATE(createdAt)
        ORDER BY day ASC
      `,
    ]);

    const count = (row: { _count: { _all: number } }) => row._count._all;
    return {
      days,
      since: since.toISOString(),
      pageViews,
      uniqueVisitors: uniqueVisitors.length,
      sessions: sessions.length,
      pagesPerSession: sessions.length ? Number((pageViews / sessions.length).toFixed(1)) : 0,
      sources: sources.map((row) => ({ label: row.source, views: count(row) })),
      referrers: referrers.map((row) => ({ label: row.referrerHost ?? 'Unknown', views: count(row) })),
      campaigns: campaigns.map((row) => ({
        source: row.campaignSource ?? 'Unspecified source',
        medium: row.campaignMedium ?? 'Unspecified medium',
        name: row.campaignName ?? 'Untitled campaign',
        views: count(row),
      })),
      countries: countries.map((row) => ({ label: row.countryCode ?? 'Unknown', views: count(row) })),
      locations: locations.map((row) => ({ label: [row.city, row.countryCode].filter(Boolean).join(', ') || 'Unknown', views: count(row) })),
      searchTerms: searchTerms.map((row) => ({ label: row.searchTerm ?? '', views: count(row) })),
      pages: pages.map((row) => ({ label: row.pagePath, views: count(row) })),
      devices: devices.map((row) => ({ label: row.deviceType, views: count(row) })),
      daily: dailyRows.map((row) => ({ day: new Date(row.day).toISOString().slice(0, 10), views: Number(row.views) })),
    };
  }

  @Post('analytics/reset')
  async reset() {
    const result = await this.prisma.analyticsEvent.deleteMany();
    return { deleted: result.count, resetAt: new Date().toISOString() };
  }
}
