'use strict';
// Nomes em inglês para quem usa o pacote; os nomes originais em português continuam disponíveis.
const lut = require('./lut.js');

module.exports = {
  ...lut,
  rgbToLab: lut.rgbParaLab,
  labToRgb: lut.labParaRgb,
  imageStats: lut.estatisticas,
  createTransfer: lut.criarTransferencia,
  generateLut: lut.gerarLUT,
  identityLut: lut.identidade,
  toCube: lut.paraCube,
  parseCube: lut.lerCube,
  applyLut: lut.aplicar,
};
