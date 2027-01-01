# Plano Quadrante · plataforma de jogos

Plataforma de **jogos de tabuleiro e de cartas para jogar junto, sem
internet**, com visual de mesa de jogos: fundo claro e neutro, um verde-feltro só no que importa (ação
principal, seleção, quem lidera) e a cor de cada jogador nas peças e na vez dele. O app se chama Plano Quadrante e
começou com um jogo novo, hoje chamado *Domínio da Teia*, um
jogo novo sobre o plano cartesiano, e agora reúne vários jogos com a mesma
identidade visual.

| Jogo | Jogadores | Espectadores |
|---|---|---|
| **Domínio da Teia** (antes "Plano Quadrante") | 2 a 4 | sim |
| **Damas** (regras do Brasil, internacional 10×10, EUA, Rússia ou Espanha) | 2 | sim |
| **Xadrez** (regras oficiais) | 2 | sim |
| **Dominó** (batida ou pontos) | 2 a 4 | sim (só na sala Wi-Fi ou você contra robôs) |
| **Última Carta** (cartas; regras oficiais ou de rua) | 2 a 6 | sim (só na sala Wi-Fi ou você contra robôs) |
| **Pife** (tradicional ou regras da casa) | 2 a 6 | sim (só na sala Wi-Fi ou você contra robôs) |
| **Poker** (Texas Hold'em) | 2 a 8 | sim (só na sala Wi-Fi ou você contra robôs) |
| **Jogo das Mentiras** (blefe com bomba) | 2 a 4 | sim (só na sala Wi-Fi ou você contra robôs) |
| **Solitário** (paciência; compra 1, 2 ou 3) | 1 | sim |
| **Jogo da velha** | 2 | sim |
| **Ludo** (sai com 6, ou com 1 ou 6; 2 ou 4 peões) | 2 a 4 | sim |
| **Forca** (palavras em português, por tema) | 1 a 4 | sim |
| **Jogo da memória** (16, 24 ou 36 cartas) | 1 a 4 | sim |
| **Siga as Cores** (sequência de cores; 4 ou 6 cores) | 1 a 4 | sim |
| **Sudoku** (fácil, médio, difícil) | 1 | sim |
| **Campo Minado** (9×9, 12×12, 15×15) | 1 | sim |
| **Racha-cuca** (4×4, 5×5, 6×6) | 1 | sim |
| **Encaixe** (blocos que caem) | 1 | sim |

O mesmo código roda de três jeitos, e **descobre sozinho** em qual está:

| Onde abre | Modo | Como se joga |
|---|---|---|
| GitHub Pages (`*.github.io`) | **Mesma tela** | Catálogo → nomes e cores → todos no mesmo aparelho. O site oferece o APK para jogar cada um no seu celular. |
| App Android (APK) | **Menu**: Mesma tela ou Sala Wi-Fi | Na sala, o app abre um servidor no celular e mostra um QR code. |
| Navegador de um amigo, pelo QR code | **Jogador** ou **espectador** | Basta estar no mesmo Wi-Fi (ou no hotspot de quem criou a sala). Funciona em Android e iPhone, sem instalar nada. |

**Catálogo com filtros:** acima dos jogos, botões filtram por **tipo**
(Tabuleiro, Cartas, Peças, Raciocínio, Memória, Ação) e por **quantidade de jogadores** (1, 2, 3–4,
5+). No celular, a fila de tipos rola para o lado sozinha, sem mexer na página. Vale no catálogo da mesma tela e no da sala Wi-Fi; o filtro fica
lembrado no aparelho, e o jogo já escolhido na sala aparece sempre.

**Celular sem "bolhas":** vale para telas estreitas e para qualquer tela de toque de até 960 px (muitos Android com "tamanho de exibição" pequeno têm mais de 700 px de largura em CSS). Em todas as telas (menu, preparação, sala de espera, placar e catálogo), as seções ficam direto no fundo, separadas por uma linha fina, e os jogos aparecem em 3 colunas, sem caixa em volta. No computador, tudo continua em cartões. Na tela inicial:
- O **cabeçalho fica fixo** e traz o **placar** numa faixa (peão, nome e vitórias de cada um; rola para o lado quando há muita gente, com "Zerar" no fim). Ele continua visível enquanto você arrasta a lista de jogos.
- No site, o botão **Baixar app** fica no cabeçalho, no lugar do selo "Mesma tela".
- Os jogos ficam direto no fundo, em **3 colunas** (mais colunas com o celular deitado).
- No computador, continua tudo em cartões, com o placar e o convite para baixar o app abaixo dos jogos.

**Mesma tela, de pé ou deitada:**
- **Celular em pé** (apoiado na mesa, um jogador de cada lado): o painel de cima fica de cabeça para baixo, virado para quem está do outro lado. No xadrez, as peças pretas também ficam viradas para o jogador delas.
- **Tela deitada** (notebook, tablet na horizontal): os painéis ficam um de cada lado do tabuleiro, os dois de pé.

**Em todos os jogos:**
- **Cor das peças:** cada jogador escolhe a sua entre 10 cores. Duas pessoas não podem ter a mesma.
- **Mestre da sala:** escolhe o jogo de cada partida no catálogo e decide quem joga e quem assiste.
- **Placar da sala:** mostra quem ganhou mais partidas. Na mesma tela, o placar da mesa soma as vitórias por nome.

## Regras do Domínio da Teia

As peças são **aranhas** numa **teia** de 81 pontos, de (-4, -4) a (4, 4),
com o centro em (0, 0). Cada ponto se liga aos vizinhos por fios que se
curvam em direção aos eixos X0 e Y0, e os eixos são fios retos. Os fios da
borda têm cores fixas: azul em cima, laranja à direita, verde embaixo e
vermelho à esquerda. Cada jogador tem 8 aranhas na reserva.

1. **Na sua vez, role os dois dados octaedros (1 a 4).** O dado *quente* anda
   na horizontal: vermelho para a esquerda, laranja para a direita. O dado
   *frio* anda na vertical: verde para baixo, azul para cima.
2. **Use um dos dois dados** para:
   - **pôr** uma aranha da reserva, contando a partir do centro: em (dado quente, 0) ou (0, dado frio);
   - **mover** uma aranha sua essa quantidade de pontos na direção do dado.
3. **A teia acaba na borda:** um movimento que sairia da teia não pode ser
   feito. (Antes o tabuleiro era infinito, e quem saía voltava pelo outro lado.)
4. **Captura (obrigatória):** cair numa aranha inimiga a captura. Ela vai
   para o seu **cativeiro**, a sua aranha sobe um nível (máximo 4) e você joga
   de novo. Uma aranha posta capturando já entra no nível 1.
5. **Bônus de nível:** depois de mover, uma aranha de nível N pode andar até
   N pontos extras em linha reta, em qualquer uma das 8 direções, só até a
   borda. Pode pular por cima das próprias aranhas e capturar no fim.
6. **Cartas:** dados com o mesmo número dão uma carta especial, que você usa
   na hora ou descarta: Bloqueio, Reverso, Salvar, +1 de nível, -1 de nível e
   Jogar novamente.
7. **Vitória:** vence quem tiver **6 inimigos em cativeiro** (com 2 jogadores)
   ou **8** (com 3 ou 4), ou quem sobrar com peças. Quem fica sem nenhuma peça
   é eliminado. Quando restam 2 jogadores, quem ficar com 2 peças ou menos no
   tabuleiro e nenhuma na reserva também é eliminado.

### Decisões tomadas onde as fontes discordavam

O PDF de regras, o `manual.html` e o protótipo (`script.js`) às vezes
dizem coisas diferentes. Estas foram as escolhas (todas marcadas com
`DECISÃO` em `web/js/games/dominio-da-teia/rules.js`):

| Ponto | Escolha | Por quê |
|---|---|---|
| Para onde vai a peça capturada | Cativeiro de quem capturou (manual) | No PDF/protótipo ela voltava para a reserva do dono, então as peças nunca acabavam e **a partida não terminava**. |
| Usar um ou os dois dados | Um só (protótipo) | Foi a decisão registrada no protótipo. |
| Empilhar peças amigas | Não pode (protótipo) | O manual permitia até 2. |
| Cartas | Usar na hora ou descartar (PDF/protótipo) | Por isso *Trocar baralho* e *Contra-ataque* ficaram fora do sorteio: só fazem sentido com cartas guardadas na mão. |
| "Jogar novamente" | Ganha uma ação extra depois da atual | No protótipo, a carta descartava a rolagem atual. |
| Peça travada | Se não houver jogada possível, aparece "Passar a vez" | No protótipo o jogo travava. |

## Jogando com os amigos (cada um no seu celular)

1. Quem vai criar a sala baixa o APK pelo site ou em
   [Releases](../../releases/latest) e instala. O Android pode pedir para
   permitir a instalação de "fontes desconhecidas".
2. Todos se conectam ao **mesmo Wi-Fi**. Sem roteador por perto? Quem criou a
   sala liga o **hotspot** do celular e os outros se conectam nele. Não precisa
   de internet.
3. Abra o app. Os amigos leem o QR code com a câmera, ou digitam o endereço
   mostrado (ex.: `http://192.168.0.12:8080`) no navegador.
4. Na sala (abas *Convidar · Pessoas · Jogo · Placar*), o mestre escolhe o
   jogo e toca em **Joga/Assiste** para decidir quem joga. Cada um escolhe a
   cor das suas peças. Depois, **Começar**.
5. Quem assiste vê a partida ao vivo. Quem chegar no meio entra assistindo.
   Ao fim, a vitória vai para o **placar da sala**.

Se a tela de alguém apagar ou a página recarregar, a pessoa volta para o mesmo
lugar na partida.

**Chat da sala:** em todos os jogos, na sala de espera e durante a partida,
o botão **Chat** abre uma janela por cima do jogo (no celular, uma folha que
sobe de baixo) com frases rápidas (*Boa jogada!*, *Sua vez!*, *Kkkk*...) e um
campo para escrever. Com a janela fechada, a mensagem nova aparece num aviso
rápido no alto e o botão mostra quantas não foram lidas. O mestre da sala
recebe, limpa (sem quebras nem caracteres invisíveis, até 200 letras; o texto
nunca vira HTML) e repassa a todos; no máximo 5 mensagens a cada 5 s por
pessoa. Quem entra ou reconecta recebe as últimas 60 mensagens. O servidor
(app ou PC) só repassa, então nada muda no app Android.

Durante a partida, o botão **Tela cheia** esconde o cabeçalho (e, onde o
navegador permite, as barras do navegador). No app, as barras do Android
ficam escondidas automaticamente; deslize da borda para vê-las.

**Tudo cabe em uma tela**, sem rolagem nem "puxar para atualizar". A partida
é uma grade simétrica: em pé, *lado A / tabuleiro / lado B* (as duas faixas
sempre do mesmo tamanho); deitado, as faixas viram colunas. O tabuleiro é
calculado para o espaço que sobra, e o painel de quem está na vez se expande
enquanto quem divide o lado com ele fica recolhido (só ícone e números).

## Como funciona por dentro

```
            ┌──────────── celular do mestre da sala (APK) ─────────────┐
            │  WebView (jogo, modo host)  ←ws→  LocalServer (Java)     │
            │  http://127.0.0.1:8080             • serve a pasta web/  │
            │  guarda o estado e valida jogadas  • /pq-info.json       │
            └──────────────────────────────────  • /ws (repassa msgs) ─┘
                                                    ↑ws        ↑ws
                                     navegador do amigo   navegador do amigo
                                   http://192.168.x.x:8080  (modo jogador)
```

- **Detecção do modo** (`web/js/env.js`): no `*.github.io` é sempre "mesma
  tela". Fora dele, o jogo procura `/pq-info.json`, que só o servidor da sala
  tem. Se existe e a página foi aberta em `127.0.0.1`/`localhost`, este
  aparelho é o criador; se foi aberta por um IP da rede, é um jogador.
- **O host manda no jogo:** o servidor só repassa mensagens. Toda a lógica
  roda no JavaScript do mestre da sala, que envia a cada jogador apenas o que
  ele pode ver (`game.view`).
- **Sem internet:** nada vem de CDN. A biblioteca do QR code fica em
  `web/vendor/`.

## Estrutura

```
web/                      a plataforma (HTML/CSS/JS puro, sem build)
  js/env.js               detecção do modo + link do APK
  js/games/index.js       ← CATÁLOGO: lista de jogos, ilustrações, capacidade
  js/games/dominio-da-teia/rules.js, ui.js
  js/games/damas/rules.js, ui.js
  js/games/xadrez/rules.js, ui.js, pieces.js (peças de xadrez em vetor)
  js/ui/gfx.js            gráficos vetoriais na resolução da tela (aranhas, peões, pedras, dados, dominó, mesas, texto)
  js/ui/table.js          "mesa" comum: grade simétrica, painéis, registro, ajuda
  js/ui/platform.js       catálogo (com filtros), seletor de cores, placar (cartão ou faixa)
  js/ui/topbar.js         cabeçalho: cada tela pode pôr uma ação e uma faixa (placar)
  js/ui/chat.js           chat da sala (janela, aviso, não lidas); regras em js/net/chat-rules.js
  js/ui/colors.js         as 10 cores e a regra de cores únicas
  js/games/domino/rules.js, ui.js
  js/games/ultima-carta/rules.js, ui.js, cards.js (cartas em vetor), fx.js (efeitos)
  js/games/pife/rules.js, ui.js
  js/games/poker/rules.js, ui.js
  js/games/mentiras/rules.js, ui.js, cards.js (cartas de Sol/Lua/Estrela e a bomba em vetor)
  js/games/solitario/rules.js, ui.js
  js/games/state.js       funções puras comuns dos jogos novos (clonar, embaralhar, registro, tempo)
  js/games/kit.js         peças de tela dos jogos novos: mesa em canvas com animação e toque longo, sons por jogada, painel de mensagem, lugares
  js/games/arts-novos.js  ilustrações do catálogo dos jogos novos, cores das bolhas e o bloco do Encaixe
  js/games/velha/, ludo/, forca/ (words.js = banco de palavras), memoria/ (icons.js = figuras),
    sudoku/, minado/, rachacuca/, cores/, encaixe/   rules.js + ui.js cada
  js/ui/cards52.js        baralho francês em vetor (Pife, Poker, Solitário)
  js/bots/                robôs (damas e xadrez: alfa-beta; Domínio da Teia: perigo; dominó: memória e bloqueio; Última Carta: ataque e memória de cores) + Web Worker
  js/ui/modal.js          janelas do próprio jogo (no lugar de confirm/prompt/dialog do navegador)
  js/modes/menu.js        menu do app: Mesma tela / Criar sala / Entrar numa sala (código ou salas na rede)
  js/ui/sound.js          efeitos sonoros 16 bits sintetizados (Web Audio, sem arquivos)
  js/modes/menu.js        menu do app (Mesma tela / Sala Wi-Fi)
  js/modes/local.js       mesma tela: catálogo → preparação → partida
  js/modes/host.js        sala: QR, jogo, quem joga/assiste, placar, autoridade
  js/modes/player.js      jogador/espectador no navegador
  js/net/relay-client.js  WebSocket com reconexão automática
  vendor/                 QR code e fontes Fredoka e Nunito (licenças MIT e OFL)
android/                  app Android (WebView + servidor NanoHTTPD + anúncio/busca de salas na rede)
server/dev-server.mjs     o mesmo servidor do app, em Node, para testar no PC
test/                     testes das regras de cada jogo
```

## Desenvolvimento

```bash
npm install
npm test          # testes das regras de cada jogo (inclui partidas aleatórias completas)
npm run dev       # sobe a sala no PC
```

- `http://localhost:8080`: você vê o menu do app (Mesma tela ou Sala Wi-Fi).
- No celular, no mesmo Wi-Fi, abra o endereço que aparece no terminal: você é um jogador.
- `http://localhost:8080/?modo=local`: modo mesma tela (igual ao GitHub Pages).

O app Android abre no Android Studio pela pasta `android/`. A pasta `web/` é
empacotada automaticamente dentro do APK.

## Como adicionar um jogo

Cada jogo é uma pasta em `web/js/games/<id>/` com:

- `rules.js`: regras como funções puras (fáceis de testar), seguindo o contrato abaixo;
- `ui.js`: `render(root, view, ctx)` usando a mesa comum (`ui/table.js`) e os
  gráficos vetoriais (`ui/gfx.js`), para manter a identidade visual, e `RULES`, o
  texto do botão "?".

```js
meta                         // { id, name, minPlayers, maxPlayers }
defaultColors(n)             // cores padrão de cada assento
setup(players)               // players = [{ id, name, color }] -> estado
act(state, playerId, action) // novo estado, ou null se a jogada é inválida
view(state, playerId)        // o que esse jogador vê (null = espectador); esconda segredos aqui!
activePlayers(state)         // ids de quem joga agora
outcome(state)               // null, ou { winners: [ids] } (vazio = empate) -> placar
```

Depois é só registrar o jogo em `web/js/games/index.js`, com nome,
ilustração (desenhada em código, 64×40) e a dica de cada assento. Os modos
(mesma tela, sala, jogador, espectador), as cores e o placar passam a
funcionar sem mexer na rede.

## Robôs (jogar contra o computador)

Todos os jogos para 2 ou mais pessoas têm robôs em **3 níveis** (os de uma pessoa só, como Sudoku e Encaixe, não precisam):
- **Na mesma tela:** na preparação, cada lugar alterna *Pessoa → Fácil → Médio → Difícil*.
- **Na sala Wi-Fi:** o mestre usa *+ Robô* na aba Pessoas. O robô entra como jogador: tem cor, joga ou assiste e conta no placar.

Os robôs pensam num Web Worker, sem travar a tela, e esperam as animações
para dar tempo de acompanhar a jogada.

**Damas** (`web/js/bots/damas.js`): minimax com poda alfa-beta. O nível é
quantos meios-lances o robô enxerga à frente:
- **Fácil:** 2 meios-lances. Julga com erro e às vezes faz um lance qualquer.
- **Médio:** 4 meios-lances.
- **Difícil:** até 12 meios-lances, com limite de tempo.

A busca nunca para no meio de uma sequência de capturas obrigatórias.

**Xadrez** (`web/js/bots/xadrez.js`): também minimax com poda alfa-beta,
e no fim da busca continua só com as capturas (para não julgar a posição
no meio de uma troca). Avalia material e posição das peças (centro,
rei protegido no meio-jogo e ativo no final).
- **Fácil:** 1 meio-lance, julga com bastante erro e às vezes faz um lance qualquer (deixa peças penduradas).
- **Médio:** 3 meios-lances.
- **Difícil:** até 6 meios-lances, com limite de tempo (~1,5 s).

Em qualquer nível, um mate encontrado é sempre jogado.

**Domínio da Teia** (`web/js/bots/dominio-da-teia.js`): o robô testa cada
jogada possível (colocar ou mover, cartas, bônus) e avalia o resultado. O
nível muda o que ele *percebe*:
- **Fácil:** jogador distraído. Em 1 de cada 4 jogadas ignora o perigo, julga com erro e esquece o bônus na metade das vezes.
- **Médio:** calcula a chance de cada peça sua ser capturada nas 64 combinações de dados dos adversários. Mas não percebe os movimentos extras das peças evoluídas, e usa o próprio bônus só para capturar.
- **Difícil:** inclui os movimentos extras dos adversários no cálculo de perigo, usa o bônus para se posicionar e escolhe o melhor alvo de cada carta.

Medido em partidas entre robôs (`test/bots.test.mjs` garante que continua assim):

| Confronto | Resultado |
|---|---|
| Damas: Médio × Fácil | ~80% de vitórias do Médio |
| Damas: Difícil × Médio | 9 vitórias, 1 empate e nenhuma derrota em 10 partidas |
| Xadrez: Médio × Fácil e Difícil × Médio | vitória do mais forte em todas as partidas testadas |
| Domínio da Teia: Médio × Fácil | ~91% de vitórias do Médio |
| Domínio da Teia: Difícil × Médio | ~68% de vitórias do Difícil |

As simulações também mostraram algo sobre o Domínio da Teia: **perceber o
perigo de ser capturado é a habilidade que mais pesa**. Ignorá-la em 1/3 das
jogadas já faz perder ~80% das partidas, mesmo com a sorte dos dados.
Esquecer o próprio bônus, sozinho, quase não muda o resultado.

**Dominó** (`web/js/bots/domino.js`): o robô só enxerga a própria mão.
- **Fácil:** joga qualquer peça que encaixe.
- **Médio:** solta as carroças cedo, mantém variedade de números na mão e, no modo pontos, faz os pontos que estiverem à vista.
- **Difícil:** tudo isso e mais:
  - **Memória:** lembra quais números cada adversário não tem (porque comprou ou passou) e tenta trancá-lo.
  - **Pontas difíceis:** conta quantas peças desconhecidas ainda servem nas pontas que vão ficar e prefere as pontas difíceis para o próximo.
  - **Defesa:** no modo pontos, evita abrir pontos para o próximo jogador.

Na batida, a sorte da distribuição pesa bastante (é uma rodada só). Mesmo
assim, o Difícil vence o Fácil em ~68% das partidas e o Médio em ~61%. No
modo pontos, o Médio vence o Fácil em ~80%.

**Última Carta** (`web/js/bots/ultima-carta.js`): o robô só enxerga a própria mão.
- **Fácil:** joga qualquer carta que sirva; às vezes esquece de gritar "Última!" e raramente pega quem esqueceu.
- **Médio:** guarda os Coringas, solta cartas que valem mais pontos e escolhe a cor de que tem mais.
- **Difícil:** tudo isso e mais:
  - **Memória de cores:** lembra em que cor cada um teve que comprar e deixa a mesa nessa cor.
  - **Ataque:** usa Pula, +2 e +4 em quem está perto de bater; com 2 jogadores, encadeia jogadas.
  - **Desafio:** desafia o +4 quando quem jogou tinha muitas cartas (mais chance de blefe).

É um jogo de muita sorte: o Médio vence o Fácil em ~63% das partidas, o
Difícil vence o Médio em ~56% e o Fácil em ~68% (simulação, 2 jogadores).

**Pife** (`web/js/bots/pife.js`): o robô só enxerga a própria mão e o descarte. Todos guardam os melés e, armados, batem com o descarte fora da vez (o Fácil às vezes demora; o Difícil nunca perde a chance).
- **Fácil:** guarda os jogos prontos, mas descarta meio ao acaso e quase não pega do descarte.
- **Médio:** conta jogos prontos e "pares" (duplas que viram jogo com mais uma carta) e descarta o que menos ajuda.
- **Difícil:** pesa cada par pelas cartas que ainda podem sair (as do descarte já eram) e não descarta o que combina com o que o próximo já pegou do descarte.

Simulação (2 jogadores, com melé): Médio vence o Fácil em ~67%; Difícil vence o Fácil em ~67% e o Médio em ~51%. Sem melé, o Difícil vence o Fácil em ~80%. Os melés deixam o jogo mais rápido e com mais sorte.

**Poker** (`web/js/bots/poker.js`): a força da mão vem de simulações (Monte Carlo): o robô sorteia as cartas que faltam centenas de vezes e conta quantas vezes venceria.
- **Fácil:** poucas simulações e muito "achismo": paga demais, desiste à toa.
- **Médio:** compara a chance de vencer com o preço de pagar (pot odds) e aposta quando está forte.
- **Difícil:** mais simulações; aposta conforme a força, semi-blefa, desconfia de aposta grande (desconta da chance) e só entra em guerra de aumentos com mão muito forte.

Simulação (mano a mano, 1000 fichas): Médio vence o Fácil em ~88%; Difícil vence o Médio em ~62% e o Fácil em ~82%.

**Jogo das Mentiras** (`web/js/bots/mentiras.js`): o robô vê só a própria mão e quantas cartas cada um jogou. Para duvidar, estima a chance de a jogada anterior ser mentira: das 8 cartas "verdadeiras" da rodada (6 do símbolo + 2 Curingas), tira as que ele tem e as que os outros já disseram ter jogado.
- **Fácil:** quase não conta cartas, duvida meio no palpite e às vezes mistura uma mentira mesmo tendo cartas certas.
- **Médio:** conta as cartas e blefa com até 2 cartas.
- **Difícil:** conta tudo, blefa com 1 carta só, fica mais cauteloso quando a própria bomba tem poucos fios e duvida de quem está prestes a ficar imune.

Simulação (mano a mano): Médio vence o Fácil em ~80%; Difícil vence o Médio em ~90%.

## Dominó

Dominó duplo-seis (28 peças), de 2 a 4 jogadores, 7 peças para cada um.

**Rodada**
- **Monte:** com 2 ou 3 jogadores sobra o monte. Quem não tem peça que encaixe compra até poder jogar; com o monte vazio, passa a vez.
- **Quem começa:** na primeira rodada, quem tem a maior carroça, jogando ela.
- **Trancado:** se ninguém consegue jogar, vence quem tem menos pontos na mão.

**Variações** (o mestre escolhe na aba *Jogo*):
- **Batida:** vence quem descartar todas as peças da mão primeiro.
- **Pontos:**
  - Se a soma das pontas for múltiplo de 5 depois da sua jogada, você marca essa soma (carroça na ponta conta dobrado).
  - Quem bate ganha os pontos das mãos dos outros, arredondados para o múltiplo de 5 mais próximo.
  - Rodadas até alguém chegar a **100**.

**Sem modo de mesma tela:** cada um vê só a própria mão, e o
celular de quem joga recebe apenas as próprias peças (dos outros, só a
quantidade). No site e na opção *Mesma tela* do app, o dominó é só **você
contra robôs**. Para jogar com amigos, use a sala Wi-Fi.

## Última Carta

Jogo de cartas de descarte, da família do *Crazy Eights* e do *Mau-Mau*,
com nome, naipes e cartas próprios da plataforma. 108 cartas em 4 naipes
(**Chama**, **Gota**, **Folha** e **Sol**): um 0 e dois de cada 1 a 9,
dois **Pula**, dois **Volta** e dois **+2** por naipe, mais 4 **Coringas** e
4 **Coringas +4**. De 2 a 6 jogadores, 7 cartas para cada.

**Regras oficiais** (padrão):
- **Na vez:** jogue uma carta da mesma cor ou do mesmo número/símbolo da carta da mesa, ou um Coringa. Sem jogar, compre 1; se ela servir, pode jogar na hora; se não, passa.
- **Pula:** o próximo perde a vez. **Volta:** inverte o sentido; com 2 jogadores, vale como Pula. **+2:** o próximo compra 2 e perde a vez. **Coringa:** escolhe a cor.
- **+4:** escolhe a cor; o próximo compra 4 e perde a vez. Só vale sem carta da cor da mesa. O próximo pode **desafiar**: se quem jogou tinha a cor, ele compra 4; se não tinha, o desafiante compra 6.
- **Carta virada no começo:** Pula, Volta, +2 e Coringa valem para o primeiro jogador; um +4 volta para o monte.
- **"Última!":** ao ficar com 1 carta, aperte o botão. Se alguém apertar **Pegar** antes de o próximo jogar, você compra 2.
- **Vitória:** quem ficar sem cartas. No modo **500 pontos**, quem bate ganha os pontos das mãos dos outros (número = valor; Pula, Volta e +2 = 20; Coringas = 50).

**Regras de rua** (as mais citadas em fóruns; o mestre liga as que quiser):
- **Empilhar +2/+4:** recebeu +2? Jogue outro +2 (ou um +4) e a compra acumulada passa adiante. Um +4 sobre outro +4 também.
- **Corte:** quem tem a carta idêntica à da mesa (mesma cor e número) joga fora da vez, e o jogo segue a partir dele.
- **7 troca, 0 gira:** o 7 troca a sua mão com a de quem você escolher; o 0 gira todas as mãos no sentido do jogo.
- **Compra até jogar:** sem carta que sirva, compra até achar uma.
- **Bate com número:** a última carta não pode ser especial.
- **+4 sem desafio:** o +4 vale a qualquer hora e ninguém desafia.

**Efeitos visuais:** cada carta especial tem animação, em todos os celulares
da sala. No **Pula**, o símbolo de bloqueio sai do meio da roda e vai até
quem perde a vez. No **+2/+4**, o "+2"/"+4" voa até quem vai comprar, e as
cartas saem do monte rapidinho, uma a uma. No **Volta**, o símbolo de reverso
surge no meio da roda, gira no novo sentido e some. Qualquer compra (inclusive
o *compra até jogar*) tira uma carta por vez do monte até a mão, e o contador
de cartas só sobe quando cada uma chega. Os robôs esperam a animação acabar.

Como o dominó, **não tem modo de mesma tela**: cada celular recebe só a
própria mão. Quem jogou um +4 também não revela se tinha a cor (só o
servidor sabe, para julgar o desafio).

## Pife

Dois baralhos (104 cartas), de 2 a 6 jogadores, 9 cartas para cada.

- **A vira e os melés:** antes de distribuir, uma carta é virada e fica exposta ao lado do monte (fora do jogo). Ela define os **melés**, os curingas da partida: o **clone** da vira (a mesma carta do outro baralho) e as cartas do **valor seguinte da mesma cor**. Ex.: vira 4 de Ouros → melés: 4 de Ouros, 5 de Ouros e 5 de Copas (dois de cada) = **5 melés**. Depois do Rei vem o Ás. Na mão, os melés aparecem com uma estrela.
- **Na vez:** compre 1 carta (do monte ou a de cima do descarte) e descarte 1. Quem pegou do descarte não pode descartar a mesma carta. **Melé do descarte** só pode ser pego se for a última carta que falta para bater.
- **Bater:** formar 3 jogos de 3 cartas com as 9 e descartar a 10ª.
  - **Trinca:** 3 cartas do mesmo valor, de naipes diferentes.
  - **Sequência:** 3 cartas seguidas do mesmo naipe (A-2-3 e Q-K-A valem; K-A-2 não).
  - O melé vale qualquer carta (um por jogo) ou ele mesmo.
- **Armado, fora da vez:** quem só precisa de uma carta pode bater com a carta de cima do descarte **mesmo fora da vez** (botão "Bater com..."), mas tem que ser rápido: se outra carta já tiver sido descartada por cima, é **choque**.
- **Caixas:** a mão fica numa caixa de 9 lugares e, embaixo, 3 caixas de 3 lugares para montar os jogos. Toque numa carta e depois noutro lugar para mover ou trocar. As cartas começam em ordem: A, 2-10, J, Q, K; Ouros, Paus, Copas, Espadas. A caixa de baixo fica verde quando o jogo fecha. Com as 3 caixas cheias, aparece **Bater!**, e a carta que sobrou em cima é o descarte.

**Regras da casa** (cada uma liga e desliga):
- **Bater de naipe:** as 9 cartas do mesmo naipe batem; o melé vale qualquer naipe.
- **Mão sem par:** se as 9 cartas recebidas não formam nem um par, bate de cara. Par aqui é valor repetido ou dupla do mesmo naipe que possa virar sequência (seguidas ou com um buraco, ex.: 5 e 7).
- **Choque:** anunciou que bateu sem ter batido, ou chegou atrasado no descarte? "Deu choque": a partir daí só pode bater com carta comprada do **monte**.
- **Com coringa** (desligada): entram os 4 coringas do baralho, que também valem qualquer carta.

A opção *Sem melé* joga sem a vira.

## Poker

Texas Hold'em sem limite, de 2 a 8 jogadores.

- **Blinds:** o botão (D) gira a cada mão e os dois seguintes põem o small e o big blind. No mano a mano, o botão é o small blind. Os blinds sobem a cada 10 ou 5 mãos, ou ficam fixos.
- **Cartas:** cada um recebe 2 fechadas; 5 abertas vão para a mesa (flop 3, turn 1, river 1). Vale a melhor mão de 5 entre as 7.
- **Na vez:** desistir, passar, pagar, apostar ou aumentar (no mínimo o último aumento) ou all-in. O painel de aumento tem atalhos: mínimo, ½ pote, pote e tudo.
- **Showdown:** quem chega até o fim mostra as cartas (só essas são enviadas aos outros celulares). All-in com menos fichas cria **potes paralelos**: cada um só disputa o que cobriu. Empate divide o pote.
- **Fim:** quem fica sem fichas sai. Vence quem ficar com todas, ou quem tiver mais depois de 20 mãos (opção).

## Jogo das Mentiras

Blefe e eliminação para 2 a 4 jogadores. Mecânica inspirada em jogos de "festa das mentiras", com nome, cartas e visual próprios.

- **Cartas:** 20 no total: 6 Sóis, 6 Luas, 6 Estrelas e 2 Curingas (o Curinga vale como o símbolo da rodada).
- **Bomba:** cada jogador tem uma bomba com 6 fios; 1 explode e 5 são seguros, e ninguém sabe qual é qual.
- **Rodada:** todos recebem 5 cartas e é sorteada a **carta da mesa** (Sol, Lua ou Estrela).
- **Na vez:** jogue de 1 a 3 cartas viradas para baixo dizendo que são do símbolo da mesa (verdade ou blefe), **ou** diga **"Mentiroso!"** para a jogada de quem jogou logo antes.
- **Revelação:** se alguma carta não é do símbolo nem Curinga, quem jogou corta um fio; se todas são certas, quem duvidou corta. Fio seguro: rodada nova (cartas embaralhadas e nova carta da mesa), começando por quem cortou. Fio que explode: o jogador está fora.
- **Imunidade:** quem joga a última carta e ninguém duvida fica imune até o fim da rodada. Se só sobrar um jogador com cartas, ele é obrigado a duvidar.
- **Vitória:** o último sobrevivente.
- **Na tela:** a mesa mostra a carta da mesa, o monte (a última jogada com a cor de quem jogou e o que foi dito) e, no duelo, as cartas viradas uma a uma com ✓/✗, o veredito e a bomba de quem perdeu. Para cortar, você escolhe um dos 6 fios coloridos. Só as cartas desafiadas vão para os outros celulares; o fio que explode só é revelado quando explode.

## Jogo da velha

Tabuleiro 3×3: um jogador é X, o outro é O. Três em linha (horizontal, vertical ou diagonal) vence; tabuleiro cheio sem linha é "velha" (empate). A cada partida nova, quem começa troca.
- **Robôs:** Fácil joga quase ao acaso (mas ganha se puder); Médio ganha, bloqueia e prefere centro e cantos; Difícil calcula tudo (minimax) e nunca perde.

## Ludo

Corrida com um dado para 2 a 4 jogadores (com 2, ficam em cantos opostos).
- **Sair do canto:** com 6 (ou com 1 ou 6, se escolhido). Opção de **4 ou 2 peões** por jogador (partida completa ou rápida).
- **Andar:** sentido horário, 52 casas na volta; depois a reta da sua cor (só sua) e o centro, com número **exato**.
- **Jogar de novo:** ao tirar 6, capturar ou levar um peão ao centro. **Três 6 seguidos** passam a vez.
- **Captura:** parar numa casa com peão de outra cor manda esse peão de volta ao canto. **Casas seguras:** as 4 saídas e as 4 estrelas.
- **Na tela:** o dado aparece no canto de quem joga (toque nele ou no botão); os peões que podem andar brilham e o destino fica marcado. Cada um no seu celular vê o próprio canto embaixo.
- **Robôs:** Fácil move qualquer peão; Médio prefere capturar, chegar ao centro e sair do canto; Difícil pesa captura, perigo (peões rivais até 6 casas atrás), casas seguras e avanço.

## Forca

Todos tentam descobrir a **mesma palavra**, um de cada vez (ou sozinho). O banco tem 280 palavras em 7 temas (animais, comidas, objetos, lugares, profissões, esportes, natureza), com acentos e palavras compostas; na preparação, escolha quais temas entram e quantas palavras (3, 5 ou 8).
- **Letra certa:** 1 ponto por letra revelada, e joga de novo. **Errada:** mais uma parte do boneco e passa a vez.
- **Arriscar a palavra:** acertou = 3 pontos + 1 por letra que faltava; errou = duas partes do boneco.
- **Última letra:** +3 de bônus. **Seis partes:** enforcado, ninguém leva a palavra.
- **Acentos não contam:** o A revela Á, Ã, Â e À; o C revela o Ç. Espaço e hífen já aparecem.
- **Vitória:** mais pontos no fim. Sozinho, vence quem acertar pelo menos metade das palavras.
- **Na tela:** o teclado fica na própria mesa (letras certas em verde, erradas apagadas); no computador dá para digitar. A palavra só vai para os celulares no fim de cada rodada.
- **Robôs:** veem só a palavra mascarada. Fácil chuta vogais e letras comuns; Médio segue a frequência das letras no português; Difícil, depois de ver algumas letras, pensa nas palavras do tema que combinam.

## Jogo da memória

Pares de figuras (sol, lua, peixe, chave, cogumelo... 18 figuras desenhadas em vetor) em **16, 24 ou 36 cartas**.
- **Na vez:** vire duas cartas. Par = fica com ele e joga de novo. Não formou par: as duas ficam à mostra até o próximo jogador virar uma carta.
- **Vitória:** mais pares. Sozinho: achar tudo com o menor número de tentativas (o tempo aparece no fim).
- As figuras das cartas viradas para baixo nunca vão para os celulares.
- **Robôs:** lembram das cartas que viram virar: Fácil das últimas 4 (e se confunde), Médio das últimas 10, Difícil das últimas 24.

## Siga as Cores

A mesa acende uma sequência de cores, cada uma com o seu som; repita na mesma ordem. Acertou tudo, a sequência ganha mais uma cor. **4 ou 6 cores**, em bolhas com símbolos diferentes (círculo, triângulo, quadrado, estrela, losango, hexágono), para quem confunde cores.
- **Sozinho:** vá o mais longe possível; a meta é 12 cores (com 4) ou 9 (com 6).
- **Em grupo:** cada um repete a sequência na sua vez e ela cresce a cada acerto. Errou, está fora, e o próximo repete a mesma sequência. Vence quem sobrar.
- **Robôs:** a memória falha mais quanto maior a sequência (e quanto mais fácil o nível).

## Sudoku

Grade 9×9 gerada na hora, sempre com **solução única**: cerca de 40 números dados no Fácil, 32 no Médio e 26 no Difícil.
- Toque numa casa e depois no número (o teclado fica na mesa). **Notas** põem números pequenos; ao escrever um número, as notas iguais nas vizinhas somem. **Dica** revela a casa escolhida.
- Número repetido na linha, coluna ou quadrado fica vermelho. O relógio começa no primeiro toque.
- No computador: setas, números, Delete e N (notas).

## Campo Minado

**9×9 com 10 minas, 12×12 com 22 ou 15×15 com 40.** A primeira casa aberta (e as vizinhas dela) nunca tem mina; casa sem número abre as vizinhas em cascata.
- **Bandeira:** toque e segure (ou botão direito), ou ligue o "modo bandeira" no alto da mesa.
- **Número com as bandeiras certas em volta:** tocar nele abre as outras vizinhas.
- As minas das casas fechadas não vão para quem assiste.

## Racha-cuca

Quebra-cabeça de peças deslizantes em **4×4, 5×5 ou 6×6**, embaralhado por movimentos válidos (sempre tem solução).
- Toque numa peça da mesma linha ou coluna do espaço: ela e as do caminho deslizam juntas. Cada linha tem uma cor, e a peça no lugar certo ganha um pontinho.
- Conta jogadas e tempo. No computador, as setas movem as peças.

## Encaixe

Blocos de quatro quadradinhos caem num poço de 10×20; complete linhas inteiras para elas sumirem. Nome e visual próprios (blocos arredondados, "de bala").
- **Pontos:** 1 linha = 100, 2 = 300, 3 = 500, 4 de uma vez = 800, vezes o nível; descer de uma vez vale 2 por casa. O nível sobe a cada 10 linhas, e a queda acelera. Dá para começar no nível 1, 4 ou 8.
- **Controles:** cinco botões grandes (esquerda, girar, direita, descer, descer de uma vez); segure para repetir. Tocar no poço também gira. No computador: setas, espaço e P (pausa).
- Mostra as próximas 3 peças e a sombra de onde a peça vai parar. Fazer **20 linhas** conta como vitória no placar.

## Solitário

A paciência clássica (Klondike), para 1 jogador; na sala Wi-Fi, os outros assistem.

- **Objetivo:** levar as 52 cartas para as 4 fundações, uma por naipe, do Ás ao Rei.
- **Colunas:** carta sobre outra de cor diferente e valor 1 acima; dá para mover uma sequência aberta inteira; coluna vazia só recebe Rei.
- **Níveis:** o monte tira **1** carta por vez no Fácil, **2** no Médio e **3** no Difícil (só a de cima do descarte vale). O descarte volta para o monte sem limite.
- **Toque inteligente:** toque numa carta e ela vai sozinha para a fundação ou para o único lugar possível; se couber em mais de um lugar, ela fica marcada e você toca no destino. Tem **Desfazer** e **Recolher**.

## Convites e app com app

**Convite pelo QR code, num Android:** antes de entrar, a pessoa escolhe:
- **Abrir no app:** se o app estiver instalado, a sala abre nele. É um link `intent://` do Android; sem o app, o navegador volta para o convite avisando que não achou o app.
- **Baixar app Android:** o APK vem **do próprio celular do mestre** (`/plano-quadrante.apk`), então funciona até no hotspot, sem internet.
- **Continuar no navegador:** sem instalar nada.

No iPhone e no computador (onde o APK não serve), a pessoa entra direto.

**Dois ou mais celulares com o app:** no menu, use **Entrar numa sala**.
- **Salas achadas na rede:** cada sala aberta anuncia na rede local (UDP broadcast, a cada segundo) o seu **código de 4 dígitos**, o nome do mestre, o jogo e quantas pessoas estão nela. A sala aparece sozinha na lista.
- **Código:** também dá para digitar o código. Ele aparece em *Convidar*, ao lado do QR.

**Por que não abre "por padrão" no app direto do QR code?** Isso exige *App
Links verificados*: um endereço **https** com um arquivo de verificação na
raiz do domínio. O convite aponta para o IP local do celular do mestre
(`http://192.168.x.x:8080`), que o Android não consegue verificar. Daria para
fazer com um site `AlerrandroV.github.io`, mas aí quem **não** tem o app
precisaria de internet para abrir o convite. O botão *Abrir no app* resolve
com um toque, sem domínio e sem internet.

## Gráficos vetoriais, cores sólidas

Tudo o que aparece nos jogos é desenhado com curvas (`ui/gfx.js`), na
**resolução real da tela**: o canvas de cada mesa ganha os pixels que o
aparelho tem (2x, 3x), então as formas ficam nítidas em qualquer celular.

O tema é **claro, de cores sólidas** (sem gradientes, sem madeira, sem
dourado, sem marrom/laranja/azul escuro na interface):
- **Fundo e superfícies:** verde bem clarinho e branco; textos em verde-grafite. Nada de roxo/lilás.
- **Destaques:** verde (botões principais, títulos, marcas de jogada), azul-céu (peça selecionada), rosa (coroa das damas, centro da teia, selos de nível, pino do dominó).
- **Mesas:** lisas, de uma cor só, com a borda um tom mais escuro: azul-céu na Última Carta, verde nos jogos de baralho, verde-água no Dominó, verde-claro e branco nas Damas e no Xadrez, a teia clara com fios verdes.
- **Peças e cartas:** cores chapadas com contorno fino; cartas brancas com naipes sólidos; versos verdes. Peças de xadrez com silhuetas clássicas, na cor de cada jogador.
- **Cores dos jogadores:** continuam as 10 para escolher (o laranja é uma delas), em tons mais claros.
- **Ícone do app:** peão branco sobre verde.
- **Fontes:** Fredoka (títulos e botões) e Nunito (textos), guardadas no app.
- **Área do jogador enxuta:** em todos os jogos menos o Domínio da Teia, o seu "painel" é só uma faixa fina (nome, cor e números) com a mão e os botões direto sobre o fundo; a mesa fica com o resto da tela. No Domínio da Teia continua o painel com os dados e as cartas especiais. Na mesma tela (dois jogadores no mesmo aparelho), os dois lados mantêm os painéis, e o fundo assume um tom bem claro da cor de quem está na vez.

As mesas continuam desenhando em "unidades" fixas (o tabuleiro de damas tem
316 unidades, a teia 300): só a escala muda conforme a tela. Fundos e
cartas são desenhados uma vez por escala e guardados em cache.

## Sons e janelas

- **Efeitos sonoros 16 bits** nos três jogos:
  - quais são: dados, peça pousando, captura, carta, promoção a dama, peça de dominó batendo, compra, pontos, vitória e derrota;
  - são sintetizados na hora (Web Audio), então funcionam sem internet e não pesam no app;
  - liga e desliga em *Menu → Som* (fica salvo no aparelho).
- **Sem janelas nativas do navegador:** confirmações, nome, placar, ajuda,
  cores e menu usam janelas do próprio jogo (`ui/modal.js`). O `confirm()`
  e o `prompt()` do navegador nem aparecem na WebView do app Android (os
  botões "Sair", "Desistir" e "Empate" não funcionavam lá por isso).

## Damas: regras de 5 países

Na preparação, escolha as regras. A **brasileira** é o padrão:
damas olímpicas no tabuleiro 8×8, casa a1 escura, 12 pedras de cada lado.

- **Começo:** as brancas começam. Em "Jogar de novo", os lados se invertem.
- **Pedra:** anda uma casa na diagonal para frente e captura para frente e para trás.
- **Dama voadora:** anda e captura em qualquer distância e pode parar em qualquer casa livre depois da peça capturada.
- **Captura obrigatória, pela lei da maioria:** vale o lance que captura mais peças, e pedra e dama valem o mesmo.
- **Peças capturadas** só saem no fim do lance e não podem ser saltadas duas vezes.
- **Promoção:** a pedra só vira dama se *terminar* o lance na última fileira.
- **Fim de jogo:** perde quem fica sem peças ou sem lances. Há empate por acordo ou por 20 lances seguidos de cada lado só com damas, sem captura. Também dá para desistir.

As outras regras mudam só o que é diferente:

| Regras | Tabuleiro | Pedra captura para trás? | Dama | Lei da maioria? | Outro detalhe |
|---|---|---|---|---|---|
| **Brasil** | 8×8, 12 pedras | sim | voadora | sim | — |
| **Internacional** | 10×10, 20 pedras | sim | voadora | sim | — |
| **EUA** (checkers) | 8×8 | não | anda e captura 1 casa | não (captura livre) | — |
| **Rússia** | 8×8 | sim | voadora | não (captura livre) | a pedra que chega à última fileira no meio de uma captura vira dama na hora e continua capturando como dama |
| **Espanha/Portugal** | 8×8 | não | voadora | sim | — |

Os robôs jogam com as regras escolhidas. Cada jogador pode trocar a cor
das pedras (o padrão é branco e preto).

## Xadrez: regras oficiais

Regras da FIDE, com as brancas começando (em "Jogar de novo", as cores se
invertem):
- **Roque** pequeno e grande: rei e torre sem ter mexido, casas entre eles livres, e o rei não pode estar em xeque, passar por casa atacada nem terminar em xeque.
- **En passant:** só no lance seguinte ao avanço duplo do peão.
- **Promoção:** uma janela pergunta se o peão vira Dama, Torre, Bispo ou Cavalo.
- **Fim:** xeque-mate; empate por afogamento, repetição tripla da posição, 50 lances de cada lado sem captura nem lance de peão, material insuficiente (rei contra rei, rei e bispo ou cavalo contra rei, só bispos da mesma cor) ou acordo. Também dá para desistir.
- **Na tela:** toque numa peça e os pontos mostram os destinos (anel nas capturas); o último lance fica marcado em amarelo-limão e o rei em xeque em vermelho. O painel mostra o último lance em notação portuguesa (R, D, T, B, C) e a vantagem de material (+3, +5…).

A geração de lances foi conferida com contagens conhecidas ("perft") da
posição inicial e de posições com roques, en passant e promoções.

## Publicação (GitHub Actions)

- **Regras originais:** `docs/regras-oficiais.pdf` e `docs/manual-original.html`.
- **Site:** `.github/workflows/pages.yml` publica `web/` a cada push na
  `main`. Ative uma vez em *Settings → Pages → Source: GitHub Actions* e
  libere o `main` em *Settings → Environments → github-pages → Deployment
  branches and tags*. O site fica na raiz (`<dono>.github.io/Plano-Quadrante/`)
  e o endereço antigo `.../web/` redireciona para ela. Se o Pages estiver publicando a raiz de um branch ("Deploy from a branch"),
  o `index.html` da raiz leva direto para `web/` (em vez de mostrar este README).
- **APK:** `.github/workflows/android.yml` compila e cria uma Release nova a
  cada mudança em `web/` ou `android/` na `main`. O botão do site aponta
  sempre para a mais recente.
- **O app não se atualiza sozinho:** o jogo vai dentro do APK, então uma
  mudança só aparece no celular depois de instalar o APK novo por cima. O
  menu do app consulta as Releases (quando há internet) e, se houver versão
  mais nova, mostra "Versão X disponível" com o botão **Atualizar**.

### Chave de assinatura

O Android só instala uma versão nova **por cima** da antiga se as duas
tiverem a mesma chave. Por isso o APK é sempre assinado com a chave fixa
`android/app/plano-quadrante.jks`, que está no repositório.

> Até a v0.1.9, cada build saía com uma chave diferente e a atualização dava
> "conflito com o pacote existente". **Desinstale a versão antiga uma vez**;
> daí em diante, as atualizações instalam por cima.

Como a chave está no repositório público, qualquer pessoa poderia assinar um
APK que o celular aceitaria como atualização. Para um projeto escolar isso
basta, desde que você só instale o APK das Releases deste repositório. Se
quiser uma chave secreta, gere uma (`keytool -genkeypair -keystore pq.jks
-alias planoquadrante -keyalg RSA -keysize 2048 -validity 10000`) e
cadastre em *Settings → Secrets and variables → Actions* os secrets
`PQ_KEYSTORE_BASE64` (saída de `base64 -w0 pq.jks`), `PQ_KEYSTORE_PASSWORD`,
`PQ_KEY_ALIAS` e `PQ_KEY_PASSWORD`. Trocar de chave exige desinstalar uma
última vez.

## Limitações conhecidas

- O mestre da sala precisa manter o app aberto. Se o Android fechar o app,
  a sala cai; ao reabrir, a partida em andamento é recuperada (até 30 min).
- Algumas redes (Wi-Fi de escola, faculdade, hotel) isolam os aparelhos entre
  si. Nesse caso, use o hotspot do celular de quem criou a sala.
- O app é só para Android. Jogadores podem usar qualquer navegador.
