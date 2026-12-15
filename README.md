# Pompeu · SIP-L23 (captação)

Dashboard somente-leitura da captação de leads do lançamento **SIP-L23** (Alberto Pompeu / Prosperus), no mesmo padrão visual da dash do webinar (`Dashboard-Pompeu-webinar`).

- `build.ps1` = **mesmo motor** da dash antiga (`scaleagenciaaa/sip-s1-dash`), só com o funil L23 → os números batem com ela. Lê as planilhas (gviz CSV, sem login) e gera `data.js` (`window.SIP`).
- `index.html` + `l23.js` + `hm.css`/`funil.css`/`l23.css` desenham as abas: Funil & Otimização (com quente × frio), Metas de Verba, Leads & Metas, Qualidade & Perfil, Visão das Páginas, Pesquisa & Grupos.
- Metas (R$ 500 mil até 10/01/2027, 80/20 Google/Meta, 70/30 quente/frio, 50 mil orgânicos, segmentos, TikTok) ficam no bloco `$FUNNELS` do `build.ps1`.
- Imposto Meta ×1,1385 em todo gasto Meta; Google sem imposto.

## Atualização
`.github/workflows/refresh.yml` roda o build no GitHub Actions e commita `data.js`.
Gatilho principal: cron-job.org faz POST em `workflow_dispatch` a cada 30 min. Reserva: schedule a cada 3h.
