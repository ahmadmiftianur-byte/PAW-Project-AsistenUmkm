import {it,expect,vi,afterEach} from 'vitest';
const diagnosis=require('../../../service/aiDiagnostics');
const ai=require('../../../service/gemini.service');
const config=require('../../../config/gemini');
const {usaha,produk}=require('../../fixtures/data');
const {median,mean,comparable,report}=require('../../../public/js/evaluation-report');
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()});

it('diagnosis hanya mengirim API key sebagai header dan menyaring model generateContent',async()=>{
  vi.stubEnv('GEMINI_API_KEY','test-only-key');
  const fetch=vi.fn(async()=>({ok:true,json:async()=>({models:[
    {name:'models/text-flash-test',supportedGenerationMethods:['generateContent']},
    {name:'models/embedding-test',supportedGenerationMethods:['embedContent']}
  ]})}));
  vi.stubGlobal('fetch',fetch);
  const result=await diagnosis.models();
  expect(result.models).toEqual(['text-flash-test']);
  expect(fetch.mock.calls[0][0]).not.toContain('test-only-key');
  expect(fetch.mock.calls[0][1].headers['x-goog-api-key']).toBe('test-only-key');
  expect(JSON.stringify(result)).not.toContain('test-only-key');
});
it('diagnosis membedakan kunci kosong dan kuota provider',async()=>{
  vi.stubEnv('GEMINI_API_KEY','');
  await expect(diagnosis.models()).rejects.toMatchObject({code:'KEY_MISSING'});
  vi.stubEnv('GEMINI_API_KEY','test-only-key');
  vi.stubGlobal('fetch',async()=>({ok:false,status:429}));
  await expect(diagnosis.models()).rejects.toMatchObject({status:429});
});
it('mempertahankan metadata token pada keluaran yang terpotong',async()=>{
  vi.spyOn(config,'getModelForName').mockReturnValue({generateContent:async()=>({response:{
    candidates:[{finishReason:'MAX_TOKENS'}],usageMetadata:{promptTokenCount:8,candidatesTokenCount:12,totalTokenCount:20}
  }})});
  await expect(ai.generate('Tes',usaha,[produk],[],'','test-truncated')).rejects.toMatchObject({
    code:'TRUNCATED',model:'test-truncated',tokens:{input:8,output:12,total:20},
    attempts:[{model:'test-truncated',called:true,code:'TRUNCATED',ms:expect.any(Number)}]
  });
});
it('model yang dipilih untuk evaluasi tidak berganti otomatis dan tetap mengirim prompt usaha',async()=>{
  const generateContent=vi.fn(async()=>({response:{text:()=> 'Jawaban',candidates:[{finishReason:'STOP'}]}}));
  const get=vi.spyOn(config,'getModelForName').mockReturnValue({generateContent});
  const result=await ai.generate('Pertanyaan',usaha,[produk],[],'','test-selected');
  expect(get).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(usaha.nama),'test-selected');
  expect(result).toMatchObject({model:'test-selected',source:'gemini',settings:{maxOutputTokens:2048}});
});
it('median dan rata-rata tidak menggabungkan model atau katalog yang berubah',()=>{
  const rows=[10,100,20,40,30].map(ms=>({ms,ok:true,source:'gemini',prompt:'Tes',model:'sama',context:{digest:'abc'}}));
  expect(median(rows)).toBe(30);
  expect(mean(rows)).toBe(40);
  expect(comparable([...rows.slice(1),{...rows[0],model:'beda'}])).toBe(false);
  expect(median([...rows.slice(1),{...rows[0],context:{digest:'beda'}}])).toBeNull();
});
it('laporan tidak menjadikan waktu error sebagai median keberhasilan',()=>{
  const rows=[1,2,3,4,5].map(id=>({id,batch:'uji',type:'latency',prompt:'Tes',ms:100,status:503,source:'provider-error',code:'BUSY'}));
  const output=report(rows);
  expect(output).toContain('Median dan rata-rata belum tersedia');
  expect(output).toContain('BUSY');
  for(const n of [1,2,3,4,5,6,7])expect(output).toContain('## '+n+'.');
});
