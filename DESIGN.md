# Sistema de design — Vault

Documento curto das decisões visuais e de movimento do projeto. A referência de qualidade é o trabalho público de [Emil Kowalski](https://github.com/emilkowalski/skills): interação rápida, movimento com propósito e acabamento consistente nos estados.

## Direção

- **Editorial e escuro**, com superfícies quentes em vez de preto puro.
- **Lime como acento único** de ação, foco e seleção; cores por categoria só aparecem em microdetalhes.
- **Serifa itálica** apenas em uma palavra do hero, para contraste com a sans geométrica.
- **Densidade controlada**: cards com prévia, tipografia legível e respiro suficiente para escanear 184 itens.
- Nada de glassmorphism generalizado, gradientes decorativos em excesso, emojis como ícones ou animação contínua.

## Tokens

Definidos em `:root`, em `assets/css/styles.css`.

### Cor

| Token | Valor | Uso |
| --- | --- | --- |
| `--bg` | `#0c0f0d` | Fundo do app |
| `--bg-deep` | `#090b0a` | Poços e barras |
| `--surface` | `#121613` | Cards e painéis |
| `--surface-2` | `#171c18` | Hover e campos |
| `--surface-3` | `#1d241f` | Elevação pontual |
| `--line` | `#29322b` | Bordas padrão |
| `--text` | `#f2f6ee` | Texto principal |
| `--text-soft` | `#c6d1c5` | Texto secundário |
| `--muted` | `#9aa79c` | Metadados |
| `--accent` | `#c7fa8b` | Ação, foco, seleção |
| `--accent-ink` | `#10160b` | Texto sobre lime |
| `--danger` | `#ffb4a8` | Erro e exclusão |

Cores de categoria: prompts lime, scripts teal, skills lilás, imagens âmbar, templates azul, tipografia rosa, paletas laranja, fontes sálvia, workflows coral.

### Tipografia

- Sans: `Inter` se instalada; fallback para system UI / Segoe UI.
- Display: `Inter Tight` com fallback; títulos com `letter-spacing` negativo leve.
- Serifa: Iowan Old Style / Palatino / Georgia, usada em itálico no hero.
- Mono: Cascadia Code / Consolas para código, seeds e metadados.
- Corpo em 15px / 1.55; títulos com `clamp()` para escalar sem quebrar o layout.
- Máximo de dois pesos por bloco. Nada de texto cinza claro sobre fundo claro.

### Espaço, raio e sombra

- Escala de espaço base 4px.
- Raios: 6 / 9 / 13 / 18 / 24 / pill.
- Sidebar 268px, topbar 64px, largura máxima de página 1640px.
- Sombras em três níveis, sempre discretas; a hierarquia vem de superfície e borda, não de blur.

## Movimento

| Token | Valor |
| --- | --- |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` |
| `--ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| `--dur-1` | `120ms` |
| `--dur-2` | `180ms` |
| `--dur-3` | `240ms` |
| `--dur-4` | `320ms` |

Regras:

1. Toda transição declara propriedades e duração; nunca `transition: all`.
2. Feedback de pressão usa `scale(0.97)` e dura menos que 150ms.
3. Hover só é aplicado com `@media (hover: hover) and (pointer: fine)`.
4. Entradas de view usam fade + deslocamento curto; saídas são mais rápidas que entradas.
5. `prefers-reduced-motion: reduce` remove deslocamento, escala e scroll suave, preservando mudanças de opacidade.
6. `prefers-reduced-transparency: reduce` troca superfícies translúcidas por cores sólidas.
7. Nada de bounce, elástico ou animação infinita decorativa.

## Componentes

- **Sidebar** com contadores por categoria, estado ativo via `aria-current` e drawer no mobile.
- **Topbar** com busca, ordenação, alternância grade/lista e ações de dados.
- **Hero** com arte SVG própria, contagem real e CTA para o acervo.
- **Chips de filtro** roláveis no mobile, com estado pressionado acessível.
- **Card** com mídia, categoria, título, descrição, tags e ações de favoritar/copiar.
- **Detalhe** em `<dialog>` nativo, com iframe isolado, metadados, origem e ações contextuais.
- **Editor** com validação inline, contadores e estados de erro por campo.
- **Toast** com ação opcional (desfazer/abrir) e tempo de leitura suficiente.
- **Gerador** em duas colunas; painel de resultado em mono e fábrica SVG com prévia ao vivo.

## Estados obrigatórios

- Hover, focus-visible, pressed, disabled, loading e erro.
- Vazio de busca, vazio de categoria, vazio de favoritos e vazio de itens próprios.
- Barra de restauração para itens ocultos.
- Falha de armazenamento com orientação para exportar backup.
- Importação inválida com mensagem específica, sem quebrar o estado atual.

## Acessibilidade

- Contraste mínimo AA para texto e controles; foco visível com anel lime.
- Skip link, landmarks, headings em ordem e `aria-live` para mudanças assíncronas.
- Diálogos nativos cuidam de foco e `Esc`; o backdrop também fecha.
- Ícones sempre `aria-hidden`, com rótulo textual no controle.
- Conteúdo de iframe em `sandbox` sem acesso ao app.
- Alvos de toque com pelo menos 40px; campos com 16px no mobile para evitar zoom no iOS.

## Mobile

- Layout de uma coluna, drawer com scrim e fechamento por `Esc`/scrim.
- `padding` com `env(safe-area-inset-*)`, alturas em `dvh` e `overscroll-behavior` contido.
- Toolbar com quebra controlada; filtros roláveis sem esconder a busca.
- Prévia de card com proporção fixa para evitar salto de layout.
- A fábrica SVG e o gerador empilham controles e mantêm a prévia visível.

## Como estender

1. Reutilize tokens existentes antes de criar novos valores.
2. Siga o padrão de card e detalhe ao adicionar tipos de conteúdo.
3. Todo novo controle precisa de hover, foco, pressed e estado desabilitado.
4. Teste em 360, 768, 1024 e 1440px, com teclado, zoom de 200% e movimento reduzido.
5. Meça o custo: prefira CSS, evite bibliotecas e mantenha o app funcional em `file://`.
