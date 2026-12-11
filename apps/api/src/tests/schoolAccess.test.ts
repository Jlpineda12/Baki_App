import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';

process.env.NODE_ENV = 'test';
const { server } = await import('../index.js');

describe('Acceso privado del colegio (/api/school/*)', () => {
  let baseUrl = '';
  const prevCode = process.env.SCHOOL_ACCESS_CODE;
  const prevName = process.env.SCHOOL_NAME;
  const prevKey = process.env.APP_ACCESS_KEY;

  before(async () => {
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    if (prevCode === undefined) delete process.env.SCHOOL_ACCESS_CODE;
    else process.env.SCHOOL_ACCESS_CODE = prevCode;
    if (prevName === undefined) delete process.env.SCHOOL_NAME;
    else process.env.SCHOOL_NAME = prevName;
    if (prevKey === undefined) delete process.env.APP_ACCESS_KEY;
    else process.env.APP_ACCESS_KEY = prevKey;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('indica required=false y nunca filtra APP_ACCESS_KEY cuando no hay SCHOOL_ACCESS_CODE configurado', async () => {
    delete process.env.SCHOOL_ACCESS_CODE;
    process.env.APP_ACCESS_KEY = 'must-never-leak';
    const res = await fetch(`${baseUrl}/api/school/status`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    const data = (await res.json()) as { required: boolean };
    assert.equal(data.required, false);

    const verifyRes = await fetch(`${baseUrl}/api/school/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '' }),
    });
    assert.equal(verifyRes.status, 200);
    const verifyData = (await verifyRes.json()) as { ok: boolean; appKey: string };
    assert.equal(verifyData.ok, true);
    assert.equal(verifyData.appKey, '');
  });

  it('rechaza código incorrecto (403) y entrega appKey solo con el código correcto del colegio', async () => {
    process.env.SCHOOL_ACCESS_CODE = 'BAKI2026';
    process.env.SCHOOL_NAME = 'Colegio Baki';
    process.env.APP_ACCESS_KEY = 'secret-app-key-123';

    const statusRes = await fetch(`${baseUrl}/api/school/status`);
    assert.equal(statusRes.status, 200);
    const status = (await statusRes.json()) as { required: boolean; schoolName: string };
    assert.equal(status.required, true);
    assert.equal(status.schoolName, 'Colegio Baki');

    const badRes = await fetch(`${baseUrl}/api/school/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'MALO123' }),
    });
    assert.equal(badRes.status, 403);
    const bad = (await badRes.json()) as { ok: boolean; appKey?: string };
    assert.equal(bad.ok, false);
    assert.equal(bad.appKey, undefined);

    const okRes = await fetch(`${baseUrl}/api/school/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '  baki2026  ' }),
    });
    assert.equal(okRes.status, 200);
    const ok = (await okRes.json()) as { ok: boolean; schoolName: string; appKey: string };
    assert.equal(ok.ok, true);
    assert.equal(ok.schoolName, 'Colegio Baki');
    assert.equal(ok.appKey, 'secret-app-key-123');
  });
});
