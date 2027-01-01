--[[
  Projeto Lumière no DaVinci Resolve
  Lê um projeto .lumiere e, na linha do tempo aberta:
    1. põe em cada clipe a LUT do plano, ou a CDL do visual salvo no projeto;
    2. cria um marcador por plano, com a câmera, a lente, as anotações e a aprovação.
  O clipe é reconhecido pelo nome do plano. Se nenhum nome bater, vale a ordem.

  Instalação: copie este arquivo para a pasta Scripts/Utility do Fusion, dentro do Resolve:
    macOS    ~/Library/Application Support/Blackmagic Design/DaVinci Resolve/Fusion/Scripts/Utility
    Windows  %APPDATA%\Blackmagic Design\DaVinci Resolve\Support\Fusion\Scripts\Utility
    Linux    ~/.local/share/DaVinciResolve/Fusion/Scripts/Utility
  Uso: Workspace > Scripts > Lumiere
]]

local M = {}

local function utf8(n)
  if n < 0x80 then return string.char(n) end
  if n < 0x800 then return string.char(0xC0 + math.floor(n / 64), 0x80 + n % 64) end
  if n < 0x10000 then return string.char(0xE0 + math.floor(n / 4096), 0x80 + math.floor(n / 64) % 64, 0x80 + n % 64) end
  return string.char(0xF0 + math.floor(n / 262144), 0x80 + math.floor(n / 4096) % 64, 0x80 + math.floor(n / 64) % 64, 0x80 + n % 64)
end

local ESCAPES = { b = "\b", f = "\f", n = "\n", r = "\r", t = "\t", ['"'] = '"', ["\\"] = "\\", ["/"] = "/" }

function M.lerJson(s)
  local pos, valor = 1, nil
  local function espaco() pos = s:find("[^ \t\r\n]", pos) or #s + 1 end
  local function falha() error("o arquivo não é um projeto Lumière válido (posição " .. pos .. ")", 0) end
  local function texto()
    pos = pos + 1
    local partes = {}
    while true do
      local i = s:find('["\\]', pos)
      if not i then falha() end
      partes[#partes + 1] = s:sub(pos, i - 1)
      if s:sub(i, i) == '"' then pos = i + 1; return table.concat(partes) end
      local e = s:sub(i + 1, i + 1)
      if e == "u" then
        local n = tonumber(s:sub(i + 2, i + 5), 16)
        if not n then pos = i; falha() end
        pos = i + 6
        if n >= 0xD800 and n < 0xDC00 and s:sub(pos, pos + 1) == "\\u" then
          local b = tonumber(s:sub(pos + 2, pos + 5), 16) or 0xDC00
          n = 0x10000 + (n - 0xD800) * 1024 + (b - 0xDC00); pos = pos + 6
        end
        partes[#partes + 1] = utf8(n)
      else
        if not ESCAPES[e] then pos = i; falha() end
        partes[#partes + 1] = ESCAPES[e]; pos = i + 2
      end
    end
  end
  function valor()
    espaco()
    local c = s:sub(pos, pos)
    if c == '"' then return texto() end
    if c == "{" or c == "[" then
      local o, fecha, n = {}, c == "{" and "}" or "]", 0
      pos = pos + 1; espaco()
      if s:sub(pos, pos) == fecha then pos = pos + 1; return o end
      while true do
        local k
        if c == "{" then
          espaco()
          if s:sub(pos, pos) ~= '"' then falha() end
          k = texto(); espaco()
          if s:sub(pos, pos) ~= ":" then falha() end
          pos = pos + 1
        else n = n + 1; k = n end
        o[k] = valor(); espaco()
        local d = s:sub(pos, pos)
        pos = pos + 1
        if d == fecha then return o end
        if d ~= "," then falha() end
      end
    end
    if s:sub(pos, pos + 3) == "true" then pos = pos + 4; return true end
    if s:sub(pos, pos + 4) == "false" then pos = pos + 5; return false end
    if s:sub(pos, pos + 3) == "null" then pos = pos + 4; return nil end
    local n = s:match("^-?%d+%.?%d*[eE]?[+-]?%d*", pos)
    if not n or not tonumber(n) then falha() end
    pos = pos + #n
    return tonumber(n)
  end
  return valor()
end

local SEM_ACENTO = { ["á"] = "a", ["à"] = "a", ["â"] = "a", ["ã"] = "a", ["é"] = "e", ["ê"] = "e", ["í"] = "i", ["ó"] = "o", ["ô"] = "o", ["õ"] = "o", ["ú"] = "u", ["ç"] = "c",
  ["Á"] = "a", ["À"] = "a", ["Â"] = "a", ["Ã"] = "a", ["É"] = "e", ["Ê"] = "e", ["Í"] = "i", ["Ó"] = "o", ["Ô"] = "o", ["Õ"] = "o", ["Ú"] = "u", ["Ç"] = "c" }

function M.chave(nome)
  local s = tostring(nome or ""):gsub("[\195][\128-\191]", SEM_ACENTO):lower()
  return (s:gsub("%.[%a%d]+$", ""):gsub("[^%a%d]+", " "):gsub("^%s+", ""):gsub("%s+$", ""))
end

--- Diz qual plano é cada clipe: primeiro pelo nome, e pela ordem só quando nenhum nome bate.
function M.casar(planos, clipes)
  local pares, usados, algum = {}, {}, false
  for i, c in ipairs(clipes) do
    local nome, melhor, tamanho = " " .. M.chave(c) .. " ", nil, 0
    for k, p in ipairs(planos) do
      local chave = M.chave(p.nome)
      if #chave > tamanho and nome:find(" " .. chave .. " ", 1, true) then melhor, tamanho = k, #chave end
    end
    if melhor then pares[i] = melhor; usados[melhor] = true; algum = true end
  end
  if not algum then for i = 1, math.min(#clipes, #planos) do pares[i] = i end end
  return pares, algum
end

local function tres(v) return string.format("%.6f %.6f %.6f", v[1], v[2], v[3]) end

function M.cdl(look)
  local c = look and look.cdl
  if type(c) ~= "table" or type(c.slope) ~= "table" or type(c.offset) ~= "table" or type(c.power) ~= "table" then return nil end
  return { NodeIndex = "1", Slope = tres(c.slope), Offset = tres(c.offset), Power = tres(c.power), Saturation = string.format("%.6f", c.saturacao or 1) }
end

function M.nota(projeto, plano)
  local linhas = {}
  local function por(v) if v and v ~= "" then linhas[#linhas + 1] = tostring(v) end end
  por(plano.camera)
  if plano.focal then por(string.format("%g mm", plano.focal)) end
  por(plano.descricao); por(plano.notas)
  local producao = type(projeto.extras) == "table" and type(projeto.extras.producao) == "table" and projeto.extras.producao[plano.id] or {}
  local cor = "Blue"
  if producao.aprovado == "sim" then cor = "Green"; por("Aprovado") elseif producao.aprovado == "refazer" then cor = "Red"; por("Refazer") end
  por(producao.nota)
  return table.concat(linhas, "\n"), cor
end

function M.aplicar(projeto, linha, lutDoPlano)
  local itens, nomes = linha:GetItemListInTrack("video", 1) or {}, {}
  for i, item in ipairs(itens) do nomes[i] = item:GetName() end
  local pares, pelosNomes = M.casar(projeto.planos or {}, nomes)
  local looks, geral = {}, nil
  for _, l in ipairs(projeto.looks or {}) do if l.plano then looks[l.plano] = l else geral = l end end
  local r = { clipes = #itens, casados = 0, luts = 0, cdls = 0, marcadores = 0, pelosNomes = pelosNomes }
  local comeco = linha:GetStartFrame()
  for i, item in ipairs(itens) do
    local plano = pares[i] and projeto.planos[pares[i]]
    if plano then
      r.casados = r.casados + 1
      local lut = lutDoPlano and lutDoPlano(plano, pares[i])
      if lut and item:SetLUT(1, lut) then r.luts = r.luts + 1
      else
        local cdl = M.cdl(looks[plano.id] or geral)
        if cdl and item:SetCDL(cdl) then r.cdls = r.cdls + 1 end
      end
      local nota, cor = M.nota(projeto, plano)
      if linha:AddMarker(item:GetStart() - comeco, cor, plano.nome or "", nota, 1) then r.marcadores = r.marcadores + 1 end
    end
  end
  return r
end

local function rodar(resolve, fusion)
  local projetoResolve = resolve:GetProjectManager():GetCurrentProject()
  local linha = projetoResolve and projetoResolve:GetCurrentTimeline()
  if not linha then print("Lumière: abra uma linha do tempo antes."); return end
  local caminho = fusion:RequestFile()
  if not caminho or caminho == "" then return end
  local f = io.open(caminho, "rb")
  if not f then print("Lumière: não deu para abrir " .. caminho); return end
  local texto = f:read("*a"); f:close()
  local ok, projeto = pcall(M.lerJson, texto)
  if not ok or type(projeto) ~= "table" or projeto.formato ~= "lumiere" then print("Lumière: " .. (ok and "esse arquivo não é um projeto Lumière" or projeto)); return end

  print("Lumière: escolha a pasta com as LUTs por plano, ou cancele para usar as CDLs do projeto.")
  local pasta, arquivos = fusion:RequestDir(), {}
  if pasta and pasta ~= "" and bmd and bmd.readdir then
    for _, a in ipairs(bmd.readdir(pasta .. "/*.cube") or {}) do if type(a) == "table" and a.Name then arquivos[#arquivos + 1] = a.Name end end
    projetoResolve:RefreshLUTList()
  end
  local function lutDoPlano(plano)
    for _, nome in ipairs(arquivos) do if M.chave(nome):gsub("^%d+ ", "") == M.chave(plano.nome) then return (pasta .. "/" .. nome):gsub("//+", "/") end end
  end
  local r = M.aplicar(projeto, linha, #arquivos > 0 and lutDoPlano or nil)
  print(string.format("Lumière: %d de %d clipes reconhecidos %s. %d LUTs, %d CDLs e %d marcadores.", r.casados, r.clipes, r.pelosNomes and "pelo nome" or "pela ordem", r.luts, r.cdls, r.marcadores))
end

local r = rawget(_G, "resolve") or (rawget(_G, "Resolve") and Resolve())
if r then rodar(r, rawget(_G, "fusion") or r:Fusion()) end
return M
