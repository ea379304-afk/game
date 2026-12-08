O mapa **Sandstone (`dust_mirage`)** (`Box3: 92.4 x 17.2 x 100.0 m`, URL `https://raw.githubusercontent.com/ea379304-afk/glbs/48d1d5ccfc5be2fe736024b671c678fe7ef0cebf/de_chateau_cs_1.6_port.glb`) já está carregando e alinhado no chão, mas apresenta problemas críticos de colisão, transição visual e desempenho no Android.

Corrija todos os pontos abaixo **exclusivamente** no carregamento e física do mapa **Sandstone (`dust_mirage`)** em `map.js` (e no fluxo de entrada da partida, se necessário), **sem alterar a geometria/visual do `.glb`, sem mexer nos outros 6 mapas, e mantendo armas, recuo, balística e HUD intactos**:

1. **Eliminar o "piscar" do mapa antigo ao entrar na partida (Carregamento Imediato):**
   - Ao selecionar/entrar no modo com **Sandstone (`dust_mirage`)**, NÃO renderize nem monte o mapa procedural antes.
   - Aguarde a promessa do `THREE.GLTFLoader` (e a construção da colisão) finalizar antes de liberar a câmera/partida (mantendo a tela de loading ativa durante esse 1–2s), além de manter cache do modelo carregado na sessão para reentradas instantâneas.
   - O mapa procedural deve ser gerado **apenas** no `onError` ou caso estoure o `timeout` (fallback de emergência).

2. **Corrigir teletransporte para telhados e 2º andar (Limite de Degrau / Step Height):**
   - Na detecção vertical de piso (*ground raycast*), **nunca** permita que o jogador ou bots subam instantaneamente para uma superfície muito acima dos pés.
   - Imponha um limite máximo de subida por frame (`MAX_STEP_HEIGHT`, ex.: `0.45m` a `0.6m` para degraus e rampas). Se a altura detectada acima dos pés ultrapassar esse limite, trate como **parede/teto bloqueando**, nunca como novo piso — eliminando o teletransporte ao encostar em paredes de casas ou beiradas.
   - Mantenha detecção de teto (*head raycast*) para impedir atravessar lajes ao pular.

3. **Remover paredes invisíveis em portas/janelas e impedir saída do mapa (Out-of-Bounds):**
   - Garanta que **nenhum** colisor invisível ou caixa do mapa procedural antigo permaneça ativo quando o `.glb` carregar (`proceduralGroup` totalmente removido/desativado da cena e da física).
   - Use colisão baseada nas malhas reais do `.glb` (com raio de cápsula/cilindro do jogador menor que a largura das portas e janelas atravessáveis) para que vãos abertos sejam passáveis sem prender o boneco.
   - Implemente **sub-stepping** no movimento horizontal (dividir deslocamentos maiores em passos curtos com multi-raycast ao redor do raio do jogador) para impedir atravessar paredes finas em alta velocidade ou queda de FPS.
   - Adicione uma barreira/perímetro externo invisível envolvente ao redor dos limites jogáveis do `Box3` do mapa (e verificação de queda fora do mapa que reposiciona no spawn seguro) para que nenhum jogador ou bot consiga escapar para fora do cenário.

4. **Otimização de Fluidez no Android (Sem alterar o visual do mapa):**
   - **Aceleração de colisão:** Não rode raycast bruto contra todas as faces do `.glb` inteiro a cada frame. Filtre apenas malhas próximas ao jogador/bots (usando bounding boxes / grid espacial ou `three-mesh-bvh` se disponível) e ignore malhas puramente decorativas minúsculas ou sem colisão.
   - **Renderização mobile leve:** Mantenha todas as malhas e texturas do mapa intactas visualmente, mas otimize o custo de GPU/CPU no Android: congele matrizes estáticas do mapa (`matrixAutoUpdate = false` após posicionar), evite recálculo de sombras dinâmicas por frame no cenário estático, aplique `anisotropy` baixo/moderado nas texturas e garanta limpeza adequada de geometrias/materiais não usados.

5. **Limpeza do banner de debug:**
   - Pode remover ou deixar minimizado o banner superior de debug agora que o `.glb` já está validado, mantendo logs apenas no console.