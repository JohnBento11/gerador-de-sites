# Vault

**Biblioteca criativa local-first para transformar briefing em direção.**

O Vault reúne prompts, skills, scripts, paletas, tipografias, imagens, templates e workflows em um único acervo navegável. É um site 100% estático: sem conta, sem banco de dados, sem backend e sem dependências externas. Favoritos, itens próprios e preferências ficam no `localStorage`; todo o resto é HTML, CSS e JavaScript puro.

![Prévia do Vault](assets/img/preview.png)

## Conteúdo

| Categoria | Itens |
| --- | ---: |
| Fontes | 49 |
| Imagens | 36 |
| Prompts | 28 |
| Scripts | 16 |
| Skills | 14 |
| Paletas | 12 |
| Tipografia | 12 |
| Templates | 10 |
| Workflows | 7 |
| **Total** | **184** |

Cada item declara a própria origem (`Confirmado no vídeo / descrição`, `Referência complementar`, `Reconstrução original` ou `Acervo original`) para separar documentação de recriação autoral.

## Recursos

- **Busca instantânea** com índice local, filtros por categoria, favoritos e “Meus itens”.
- **Grade ou lista**, ordenação A–Z / recentes e carregamento progressivo.
- **Detalhe completo** com prévia isolada em iframe `sandbox`, código copiável e link da fonte.
- **Itens pessoais**: criar, editar, excluir com desfazer e ocultar itens públicos de forma reversível.
- **Backup em JSON** com importação e mesclagem por `id`, além de exportação do catálogo em `catalog.js`.
- **Gerador de direção criativa**: briefing, objetivo, estética, motion e paletas reais extraídas do acervo.
- **Fábrica de fundos SVG**: cinco estilos determinísticos, proporções, cores, densidade e semente; baixe, copie ou salve no acervo.
- **Estado compartilhável na URL** e sincronização automática entre abas.
- **Acessibilidade**: foco visível, diálogos nativos, regiões `aria-live`, contraste AA e suporte a `prefers-reduced-motion`.
- **Funciona em `file://`** — basta abrir o `index.html`, sem servidor.

## Como usar

### Direto do disco

1. Baixe ou clone este repositório.
2. Abra `index.html` em um navegador moderno.

### Servidor local (opcional)

Qualquer servidor estático funciona:

```bash
# Python
python -m http.server 8000

# Node
npx serve .
```

Depois acesse `http://localhost:8000`.

### Atalhos

| Atalho | Ação |
| --- | --- |
| `/` ou `Ctrl/Cmd + K` | Focar a busca |
| `Esc` | Fechar diálogo ou menu lateral |
| `Tab` / `Shift + Tab` | Navegar entre controles |
| `Enter` / `Espaço` | Acionar o controle focado |

## Estrutura

```text
.
├── index.html                  # App shell, views, diálogos e sprite SVG
├── assets
│   ├── css
│   │   └── styles.css          # Tokens, layout, componentes e responsividade
│   ├── img                     # Ícones, favicon e capa social
│   └── js
│       ├── catalog.js          # Catálogo público (window.VAULT_CATALOG)
│       └── app.js              # Estado, UI, geradores e persistência
├── .github/workflows/pages.yml # Deploy automático no GitHub Pages
├── site.webmanifest            # Metadados de instalação
├── robots.txt                  # Indexação em produção
├── DESIGN.md                   # Sistema de design e decisões
├── LICENSE
└── README.md
```

Sem build, sem `package.json`, sem dependências. Os scripts usam `defer` e são clássicos, na ordem `catalog.js` → `app.js`.

## Personalizar o catálogo

O catálogo público fica em `assets/js/catalog.js`:

```js
window.VAULT_CATALOG = [
  {
    id: "v001",
    category: "Prompts",
    title: "Nome do item",
    description: "Uma linha de contexto.",
    content: "Conteúdo copiável.",
    url: "https://exemplo.com",
    tags: ["tag", "outra tag"],
    preview: "",
    source: "Acervo original",
    kind: "text",
    asset: ""
  }
];
```

Tipos de conteúdo (`kind`):

| `kind` | Uso |
| --- | --- |
| `text` | Texto/markdown copiável; sem prévia visual. |
| `html` | Marcação e CSS de prévia. Também aceita documento completo com `<!doctype html>`. |
| `demo` | Demonstração renderizada em iframe. |
| `asset` | SVG inline, caminho em `assets/` ou URL de imagem. |

### Sem editar código

- Use **Novo item** para criar itens locais.
- Use **Backup** para exportar/importar seus dados.
- Em **Método do vídeo → Exportar catálogo completo**, gere um novo `catalog.js` com os itens visíveis, incluindo os seus, e substitua o arquivo no repositório.

## Dados e privacidade

- Chave de armazenamento: `vault:library:v2` (migra automaticamente `vault-creative-v1`).
- Nada é enviado para servidores. O clipboard usa a Clipboard API com fallback.
- Limpar os dados do site remove favoritos, itens e preferências. Exporte um backup antes.
- Não publique dados privados em repositórios públicos.

## Publicar no GitHub Pages

1. Crie um repositório e envie os arquivos na raiz.
2. Em **Settings → Pages → Build and deployment**, selecione **Source: GitHub Actions**.
3. Faça push na branch `main`. O workflow `.github/workflows/pages.yml` publica a raiz do projeto.

Alternativa sem Actions: **Deploy from a branch** → `main` → `/ (root)`.

O `index.html` funciona em qualquer subpasta. Para Open Graph em redes sociais, troque `assets/img/og-cover.png` por uma URL absoluta após o deploy.

## Acessibilidade e performance

- Landmarks semânticos, skip link, `aria-current`, `aria-live` para resultados e toasts.
- Diálogos nativos com restauração de foco; fechamento por `Esc` e clique no backdrop.
- Foco visível de alto contraste e alvos de toque generosos.
- `prefers-reduced-motion`, `prefers-contrast`, `prefers-reduced-transparency` e modo de impressão.
- Inputs com 16px no toque, `100dvh`, safe areas e `overscroll-behavior`.
- Capas em iframe são montadas sob demanda com `IntersectionObserver` e mantidas em cache ao filtrar.
- Nenhuma requisição externa para carregar a interface.

## Créditos

- Curadoria e reconstrução originais.
- Estrutura de design e movimento orientada pelas [skills públicas de Emil Kowalski](https://github.com/emilkowalski/skills).
- Método de referência: [vídeo de Bárbara Fróes](https://www.youtube.com/watch?v=t1bT_lB3Pd4). Este projeto não reproduz conteúdo privado de cursos; as prévias são reconstruções.

## Licença

Código e curadoria sob [MIT](LICENSE). Fontes, imagens, marcas e materiais de terceiros citados no catálogo pertencem aos respectivos autores — confira a licença de cada item antes de uso comercial.
