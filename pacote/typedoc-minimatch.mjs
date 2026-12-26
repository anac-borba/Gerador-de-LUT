/**
 * O TypeDoc 0.28 chama `matchOne`, que saiu do minimatch 11. Esta ponte usa o `match` parcial, que dá a mesma resposta,
 * e permite usar a versão corrigida. Pode ser apagada quando o TypeDoc aceitar o minimatch 11.
 */
import { Minimatch } from 'minimatch';

Minimatch.prototype.matchOne ??= function (partes, _linha, parcial) { return this.match(partes.join('/'), parcial); };
