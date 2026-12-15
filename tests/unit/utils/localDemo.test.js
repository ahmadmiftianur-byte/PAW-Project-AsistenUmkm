import { it, expect, vi, afterEach } from 'vitest';
const {enabled,requireLocalDemo} = require('../../../middlewares/localDemo');
const {validateProduct} = require('../../../utils/validateProduct');
const controller = require('../../../controllers/demo.unsafe.controller');
const db = require('../../../config/database');
const {produk} = require('../../fixtures/data');
afterEach(()=>vi.unstubAllEnvs());

it('demo tidak dapat diaktifkan pada produksi atau diakses dari jaringan luar',()=>{
  vi.stubEnv('ENABLE_VULN_DEMO','true');
  vi.stubEnv('NODE_ENV','production');
  expect(enabled()).toBe(false);
  vi.stubEnv('NODE_ENV','development');
  const res={status:vi.fn().mockReturnThis(),send:vi.fn()};
  const next=vi.fn();
  requireLocalDemo({socket:{remoteAddress:'192.168.1.1'}},res,next);
  expect(res.status).toHaveBeenCalledWith(403);
  expect(next).not.toHaveBeenCalled();
});
it('batas numerik database diterima dengan format yang sesuai',()=>{
  expect(validateProduct({...produk,harga:'9999999999.99',stok:'2147483647'}).errors).toEqual([]);
  expect(validateProduct({...produk,harga:'18000.001'}).errors).not.toEqual([]);
});
it('demo SQL memakai tabel sementara dan selalu rollback, termasuk saat gagal',async()=>{
  const queries=[];
  const client={query:vi.fn(async sql=>{
    queries.push(sql);
    if(sql.startsWith('SELECT') && !sql.includes('$1')) throw Error('uji kegagalan');
    return {rows:[]};
  }),release:vi.fn()};
  vi.spyOn(db,'connect').mockResolvedValue(client);
  await expect(controller.sqlInjectionDemo({query:{q:"' OR '1'='1"}},{render:vi.fn()})).rejects.toThrow('uji kegagalan');
  expect(queries).toContain('CREATE TEMP TABLE week12_produk(nama text, harga numeric) ON COMMIT DROP');
  expect(queries.at(-1)).toBe('ROLLBACK');
  expect(client.release).toHaveBeenCalledOnce();
});
it('frame mentah terisolasi dari origin, cookie dan koneksi jaringan',()=>{
  const res={set:vi.fn(),removeHeader:vi.fn(),render:vi.fn()};
  controller.rawFrame({query:{input:'<b>uji</b>'}},res);
  const csp=res.set.mock.calls[0][1];
  expect(csp).toContain("sandbox allow-scripts allow-modals;");
  expect(csp).not.toContain('allow-same-origin');
  expect(csp).toContain("connect-src 'none'");
});
