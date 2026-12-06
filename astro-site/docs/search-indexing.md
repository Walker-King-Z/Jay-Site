# 准备搜索引擎收录

本次只准备抓取配置、站点验证入口和提交材料，不向 Google、Bing 或百度发送收录请求。平台签发的真实验证码尚未取得，不能把预留配置视为已经验证成功。

## 先检查 Cloudflare 规则

2026-12-06 实测 `https://labj.dev/robots.txt`：Cloudflare 在源站内容前追加了 `Baiduspider: Disallow: /`；源站此前没有真实 robots 文件，静态站回退又把首页 HTML 拼入响应。

仓库已补充 `public/robots.txt`，允许普通搜索引擎和 Baiduspider 抓取页面、排除 `/api/`，并声明正式站点地图。原有其他爬虫的禁止规则已保留在此文件中。

**发布后仍须核对 Cloudflare 追加规则，不能仅以本地构建通过判定百度已允许。**

1. 在 Cloudflare 选择 `labj.dev`，进入 Security Settings，筛选 Bot traffic，打开 AI Crawler and Agent access policies。
2. 检查 Search 策略是否阻止百度，并查看 Enable Bot Preference Sync 自动生成的规则。
3. 优先只调整百度相关策略。若无法单独调整，可在确认仓库 robots 已发布后，关闭自动追加 robots 的 Bot Preference Sync，由仓库维护完整 robots。不要为此关闭整个 WAF、Bot Fight Mode 或其他安全防护。
4. 回读线上文件，确认没有 HTML，没有对 Baiduspider 的整站禁止规则，且 Sitemap 地址正确。

现有命令行 OAuth 可管理 Pages 和 D1，但读取 zone 的 Bot Management 配置返回 403；本次未修改 Cloudflare 抓取策略，也未扩大认证权限。这一步须通过有权限的 Cloudflare 会话完成。

## 添加三家平台的验证信息

正式站点统一为 `https://labj.dev/`，站点地图统一为 `https://labj.dev/sitemap-index.xml`。不要提交 `pages.dev`、本地开发地址或带追踪参数的 URL。

| 平台 | 添加的资源 | 推荐验证方式 | 标签验证备用配置 |
| --- | --- | --- | --- |
| [Google Search Console](https://search.google.com/search-console/about) | 域名资源 `labj.dev`，或网址前缀资源 `https://labj.dev/` | 域名资源使用平台给出的 DNS TXT；网址前缀资源可用 HTML 标签 | `PUBLIC_GOOGLE_SITE_VERIFICATION` → `google-site-verification` |
| [Bing Webmaster Tools](https://www.bing.com/webmasters/) | `https://labj.dev/` | HTML 标签；若 Google 已验证，也可按平台提供的导入流程操作 | `PUBLIC_BING_SITE_VERIFICATION` → `msvalidate.01` |
| [百度搜索资源平台](https://zy.baidu.com/) | 选择 HTTPS 并添加 `labj.dev` | HTML 标签或平台提供的真实验证文件 | `PUBLIC_BAIDU_SITE_VERIFICATION` → `baidu-site-verification` |

本地需要验证标签时：

```sh
cp .env.example .env
```

把平台给出的完整 `<meta>` 标签中 **content 属性的原始值**填到对应变量，不要粘贴整段标签。空值不会输出标签；验证码不会由本项目自行生成。

生产环境在 Cloudflare Pages 的 Production 构建环境变量中设置对应值，重新构建部署后才会出现在静态 HTML 中。只改运行时变量不会改变已经构建的页面。本地 `.env` 被 Git 忽略；这些验证值会公开出现在网页中，不能填入账号密码或 API Token。

Google 的域名资源必须用 DNS 验证，不能用这里的 HTML 标签代替。DNS TXT 使用平台给出的完整记录内容，包括 `google-site-verification=` 前缀，不覆盖已有 TXT 记录，验证后保留记录。

如果使用文件验证，将平台下载的原始文件按原名放入 `public/` 后部署。核对 URL 返回的内容与原文件一致；只返回 200、但内容为首页 HTML，不算验证成功。

## 生成可提交的 URL 清单

在 `astro-site/` 目录执行：

```sh
npm run prepare:indexing
```

此命令先生产构建，再检查 robots 文件、站点地图域名、所有地图内页面的 canonical，以及是否意外标记 noindex。每个页面必须且只能有一个 canonical，与 sitemap URL 一致；查询参数和片段不进入 canonical。

材料生成在被 Git 忽略的 `.astro/indexing/`：

- `urls.txt`：本次构建全部 sitemap URL，一行一个。
- `article-urls.txt`：文章详情页 URL，排除文章列表页。

清单按构建动态生成，新增文章后重新执行即可。它们不会作为公开资源发布，也不会自动发送给任何搜索引擎。

## 正式提交前逐项核对

- [ ] SEO 改动已审阅并发布到 `labj.dev`。
- [ ] 线上 robots 为纯文本，百度允许抓取，Cloudflare 没有再追加相反规则。
- [ ] 首页、文章页和中文 slug 页的 canonical 都指向 `https://labj.dev/` 下对应的正式 URL。
- [ ] sitemap index 与子 sitemap 可读取，返回 XML 而非首页 HTML。
- [ ] 三家平台分别取得真实验证记录，部署或配置后完成所有权验证。
- [ ] 只向自己的平台账号验证，不使用第三方账号的验证信息。
- [ ] 用户确认开始正式提交后，再进行以下操作。

| 平台 | 提交准备 | 正式提交动作 |
| --- | --- | --- |
| Google | 已验证资源、sitemap URL、首页及代表性文章 URL | 在 Sitemaps 中提交 `sitemap-index.xml`；URL Inspection 检查代表性页面，必要时请求编入索引 |
| Bing | 已验证站点、同一 sitemap URL | 在 Sitemaps 中提交地图；使用 URL Inspection 查看发现和抓取情况 |
| 百度 | 已验证 HTTPS 站点、`article-urls.txt` | 按账号实际开放的普通收录/链接提交入口提交文章；若提供 sitemap 权限，再提交地图，不假定所有账号都有该入口 |

本阶段不配置百度推送 Token、Bing API Key 或自动 IndexNow 推送。后续如需自动提交，另外获取相应凭证并通过受保护的环境变量使用，不放入公开的 `PUBLIC_*` 变量。

## 参考

- [Google 所有权验证](https://support.google.com/webmasters/answer/9008080?hl=zh-Hans)
- [Google 站点地图](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=zh-cn)
- [Bing 添加和验证站点](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b)
- [Bing 提交站点地图](https://www.bing.com/webmasters/help/sitemaps-3b5cf6ed)
- [Cloudflare 托管 robots 行为](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/)
