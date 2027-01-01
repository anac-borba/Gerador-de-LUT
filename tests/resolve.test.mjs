import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import fengari from 'fengari';

const { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;
const SCRIPT = readFileSync('resolve/Lumiere.lua', 'utf8');

function rodar(codigo, globais = {}) {
  const L = lauxlib.luaL_newstate();
  lualib.luaL_openlibs(L);
  for (const [k, v] of Object.entries({ SCRIPT, ...globais })) { lua.lua_pushstring(L, to_luastring(v)); lua.lua_setglobal(L, to_luastring(k)); }
  if (lauxlib.luaL_dostring(L, to_luastring(codigo)) !== lua.LUA_OK) throw new Error(to_jsstring(lua.lua_tostring(L, -1)));
  return to_jsstring(lua.lua_tostring(L, -1));
}

test('script do Resolve: lê o projeto do site com acentos e números', () => {
  const s = rodar('local M = load(SCRIPT)(); local p = M.lerJson(PROJETO); return p.formato .. "|" .. #p.planos .. "|" .. p.planos[1].nome .. "|" .. p.planos[1].focal', { PROJETO: readFileSync('exemplos/projeto.lumiere', 'utf8') });
  assert.match(s, /^lumiere\|\d+\|O laboratório\|35(\.0)?$/);
  assert.equal(rodar('local M = load(SCRIPT)(); return M.lerJson([["\\u00e9 \\ud83c\\udfac \\"x\\""]])'), 'é 🎬 "x"');
  assert.match(rodar('local M = load(SCRIPT)(); local ok, e = pcall(M.lerJson, "{oi"); return tostring(ok) .. e'), /^falseo arquivo não é/);
});

test('script do Resolve: aplica LUT ou CDL no clipe certo e marca cada plano', () => {
  const projeto = { formato: 'lumiere', planos: [{ id: 'a', nome: 'Plano 1', focal: 35, notas: 'janela' }, { id: 'b', nome: 'Ação 10' }, { id: 'c', nome: 'Plano 10' }], looks: [{ plano: 'a', cdl: { slope: [1, 1.1, 1.2], offset: [0, 0, 0.01], power: [1, 1, 1], saturacao: 0.9 } }], extras: { producao: { b: { aprovado: 'sim' }, c: { aprovado: 'refazer', nota: 'foco' } } } };
  const s = rodar(`
    local M, registro = load(SCRIPT)(), {}
    local function clipe(nome, inicio) return { GetName = function() return nome end, GetStart = function() return inicio end,
      SetLUT = function(_, n, c) registro[#registro + 1] = nome .. " lut " .. n .. " " .. c; return true end,
      SetCDL = function(_, c) registro[#registro + 1] = nome .. " cdl " .. c.NodeIndex .. " " .. c.Slope .. " " .. c.Saturation; return true end } end
    local linha = { GetStartFrame = function() return 86400 end,
      GetItemListInTrack = function() return { clipe("plano_10.mov", 86400), clipe("Acao-10_take2.mp4", 86500), clipe("PLANO 1.mov", 86600), clipe("bastidor.mov", 86700) } end,
      AddMarker = function(_, q, cor, nome, nota, d) registro[#registro + 1] = "marca " .. q .. " " .. cor .. " " .. nome .. " [" .. nota:gsub("\\n", "/") .. "]"; return true end }
    local r = M.aplicar(M.lerJson(PROJETO), linha, function(p) return p.id == "b" and "/luts/02.cube" or nil end)
    registro[#registro + 1] = r.casados .. " " .. r.luts .. " " .. r.cdls .. " " .. r.marcadores
    return table.concat(registro, ";")`, { PROJETO: JSON.stringify(projeto) });
  assert.deepEqual(s.split(';'), ['marca 0 Red Plano 10 [Refazer/foco]', 'Acao-10_take2.mp4 lut 1 /luts/02.cube', 'marca 100 Green Ação 10 [Aprovado]', 'PLANO 1.mov cdl 1 1.000000 1.100000 1.200000 0.900000', 'marca 200 Blue Plano 1 [35 mm/janela]', '3 1 1 3']);
});
