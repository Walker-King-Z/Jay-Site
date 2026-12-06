# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## Page view stats

The sidebar reads daily and weekly page views from `/api/stats`, served by a
Cloudflare Pages Function backed by D1.

1. Create the D1 database and apply `db/stats.sql`:

   ```sh
   npx wrangler d1 create labj-stats
   npx wrangler d1 execute labj-stats --remote --file=db/stats.sql
   ```

2. In the Cloudflare Pages project, bind the database as `STATS_DB` under
   **Settings > Bindings**, then redeploy the project so the binding takes
   effect.

3. Confirm that the Pages project root is `astro-site`, because Cloudflare
   reads Functions from `functions/` relative to that root.

The endpoint counts only `labj.dev`, `www.labj.dev`, and localhost. Preview
deployments can read stats but do not increment them.

## 搜索引擎收录准备

执行 `npm run prepare:indexing` 可构建站点、检查 robots 与 canonical，并生成待提交 URL 清单；不会发送收录请求。

Google、Bing 和百度的站点验证变量见 `.env.example`，完整流程及 Cloudflare 百度抓取规则注意事项见 [收录准备指南](docs/search-indexing.md)。

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
