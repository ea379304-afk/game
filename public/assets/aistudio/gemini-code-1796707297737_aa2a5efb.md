Carregue o modelo `.glb` da **AK-47** via `THREE.GLTFLoader` usando a URL direta:
`https://drive.google.com/uc?export=download&id=1LzulNOIpTRT6b-VPd6nh-o_vi4WUbW5r`

Regras do teste:
1. Altere APENAS a AK-47: mantenha todas as outras armas, lógicas de disparo, balística, recuo ("kick") e flash de boca intactos.
2. Mantenha um fallback automático para a geometria procedural atual da AK-47 caso o link falhe, seja bloqueado no navegador/WebView (CORS) ou não seja encontrado.
3. Deixe variáveis fáceis de ajustar no topo/configuração da AK-47 para escala (`scale`), posição (`position`) e rotação (`rotation`) na visão em primeira pessoa / inspeção.
4. Garanta que os materiais e texturas carreguem sem travar o desempenho no Android nem gerar erros fatais no console.