import { Router, type Request } from 'express';
import { parseDate } from '../../src/core/chart';
import { hourOf } from '../../src/core/constants';
import { AiError } from '../ai/types';
import type { Identity } from '../auth';
import type { ProfileStore } from '../db';

const DOB_ISO_RE = /^(19|20|21)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const VALID_GENDERS = new Set(['Nam giới', 'Nữ giới']);
const ALLOWED_CREATE_KEYS = new Set(['name', 'dob', 'hour', 'gender', 'viewYear', 'analyses', 'readings']);
const ALLOWED_PATCH_KEYS = new Set(['name', 'dob', 'hour', 'gender', 'viewYear', 'clearReadings']);

const plainObject = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

function assertNonEmptyText(value: unknown, maxLen: number, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > maxLen) {
    throw new AiError(400, `${label} không hợp lệ (1–${maxLen} ký tự).`);
  }
  return value.trim();
}

function assertValidBirth(data: { dob?: unknown; hour?: unknown; gender?: unknown }) {
  if (typeof data.dob !== 'string' || !DOB_ISO_RE.test(data.dob)) {
    throw new AiError(400, 'Ngày sinh phải có dạng YYYY-MM-DD (năm 1900–2199).');
  }
  parseDate(data.dob);
  if (typeof data.hour !== 'string' || !hourOf(data.hour)) {
    throw new AiError(400, 'Giờ sinh không hợp lệ.');
  }
  if (typeof data.gender !== 'string' || !VALID_GENDERS.has(data.gender)) {
    throw new AiError(400, 'Giới tính không hợp lệ.');
  }
  return { dob: data.dob, hour: data.hour, gender: data.gender };
}

function assertValidViewYear(value: unknown): string {
  if (value === undefined) return String(new Date().getFullYear());
  if (typeof value !== 'string' || value.length === 0 || value.length > 20) {
    throw new AiError(400, 'viewYear không hợp lệ.');
  }
  return value;
}

function assertNoExtraKeys(body: Record<string, unknown>, allowed: Set<string>) {
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) {
      throw new AiError(400, `Trường không được phép: ${key}`);
    }
  }
}

export function createProfileRouter({
  profiles,
  identify,
}: {
  profiles: ProfileStore;
  identify: (req: Request) => Promise<Identity | null>;
}) {
  const router = Router();

  router.use(async (req, res, next) => {
    try {
      const identity = await identify(req);
      if (!identity) throw new AiError(401, 'Hãy đăng nhập để quản lý hồ sơ.');
      res.set('Cache-Control', 'no-store');
      res.locals.identity = identity;
      next();
    } catch (error) {
      next(error);
    }
  });

  const uidOf = (res: { locals: Record<string, unknown> }) => (res.locals.identity as Identity).uid;

  router.get('/', async (_req, res, next) => {
    try {
      const list = await profiles.listByUid(uidOf(res));
      res.json({ profiles: list });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', async (req, res, next) => {
    try {
      const body = plainObject(req.body);
      if (!Object.keys(body).length) throw new AiError(400, 'Thiếu dữ liệu hồ sơ.');
      assertNoExtraKeys(body, ALLOWED_CREATE_KEYS);
      const name = assertNonEmptyText(body.name, 100, 'Tên hồ sơ');
      const { dob, hour, gender } = assertValidBirth(body);
      const viewYear = assertValidViewYear(body.viewYear);
      const rawReadings = body.readings ?? (plainObject(body.analyses).v2);
      if (rawReadings !== undefined && (rawReadings === null || typeof rawReadings !== 'object' || Array.isArray(rawReadings))) {
        throw new AiError(400, 'Dữ liệu bài luận không hợp lệ.');
      }
      const analyses = body.analyses && typeof body.analyses === 'object' && !Array.isArray(body.analyses)
        ? (body.analyses as Record<string, unknown>)
        : { v2: rawReadings ?? {} };
      const created = await profiles.create(uidOf(res), {
        name,
        dob,
        hour,
        gender,
        viewYear,
        createdAt: new Date().toISOString(),
        analyses,
      });
      res.status(201).json({ profile: created });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id', async (req, res, next) => {
    try {
      const body = plainObject(req.body);
      assertNoExtraKeys(body, ALLOWED_PATCH_KEYS);
      const patch: { name?: string; dob?: string; hour?: string; gender?: string; viewYear?: string } = {};
      if ('name' in body) patch.name = assertNonEmptyText(body.name, 100, 'Tên hồ sơ');
      if ('dob' in body || 'hour' in body || 'gender' in body) {
        Object.assign(patch, assertValidBirth(body));
      }
      if ('viewYear' in body) patch.viewYear = assertValidViewYear(body.viewYear);
      const clearReadings = body.clearReadings === true;
      const ok = await profiles.update(uidOf(res), req.params.id, patch, clearReadings);
      if (!ok) throw new AiError(404, 'Không tìm thấy hồ sơ.');
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const ok = await profiles.remove(uidOf(res), req.params.id);
      if (!ok) throw new AiError(404, 'Không tìm thấy hồ sơ.');
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id/readings', async (req, res, next) => {
    try {
      const body = plainObject(req.body);
      const key = assertNonEmptyText(body.key, 120, 'Khóa bài luận');
      const reading = plainObject(body.reading);
      if (typeof reading.text !== 'string' || !reading.text.trim() || typeof reading.at !== 'string') {
        throw new AiError(400, 'Nội dung bài luận không hợp lệ.');
      }
      const dropped = Array.isArray(body.dropped)
        ? body.dropped.filter((k): k is string => typeof k === 'string' && k.length > 0 && k.length <= 120)
        : [];
      const ok = await profiles.saveReading(uidOf(res), req.params.id, key, reading, dropped);
      if (!ok) throw new AiError(404, 'Không tìm thấy hồ sơ.');
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
