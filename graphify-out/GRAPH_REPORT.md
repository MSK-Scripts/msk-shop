# Graph Report - msk-shop  (2026-12-09)

## Corpus Check
- 573 files · ~404,560 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 3665 nodes · 11043 edges · 192 communities (167 shown, 25 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 127 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `56eee3fb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- legalForms.ts
- products.ts
- getClientIp
- devDependencies
- dashboard-host/route.ts
- dependencies
- Design System: MSK Scripts Shop
- ResourcesClient.tsx
- TypeScript Configuration
- routes.ts
- Header.tsx
- scripts/deploy.sh (Server Deploy Script)
- imageUploads.ts
- Tebex API Reference (5 HTTP APIs)
- sitemap.ts
- ticketBotApi.ts
- TemplatesArea.tsx
- adminImages.ts
- botDashboardProxy.ts
- domain/route.ts
- fivem/page.tsx
- authorizeGuild
- useLang
- botProvision.ts
- getRequestLang
- sponsorLink.ts
- admin/page.tsx
- giveawaySectionMetadata
- categories/[id]/page.tsx
- package.json
- Footer.tsx
- Tier
- NPM Scripts
- imagePipeline.ts
- LangProvider.tsx
- adminFixtures.ts
- helpers.ts
- Privacy Policy (EN)
- [name]/page.tsx
- Hosted Bot Management Service
- Brand Identity Assets
- Stripe Reconciliation Script
- giveawaySubPageMetadata
- Terms & Conditions (EN)
- tools/page.tsx
- Giveaway Bot Marketing
- File Cleanup Script
- i18n.ts
- bot-provision.js
- adminMask.ts
- Subscription and SSL Terms
- MSK Scripts Shop
- Ticket Bot Marketing
- Kanbanly Project Management
- Kanbanly Brand Identity
- Application Forms Product
- Fuel System Script
- Handcuffs Script
- Ticket Bot Features
- Vehicle Keys Script
- Transcript Image Repair
- Giveaway Bot Privacy
- TicketBotLanding.tsx
- Core Framework Script
- Engine Toggle Script
- Garage System Script
- sponsors.test.ts
- Vehicle Admin Tool
- Documentation Branding
- Health Check API
- publicImageApi.test.ts
- Codeberg Mirror Workflow
- Kanbanly Marketing
- Visual Brand Identity
- Pastebin Service
- MSK Giveaway Bot
- MSK Scripts Shop (headless storefront)
- URL Shortener Marketing
- images/upload/route.ts
- Code Coverage CI
- Auth URL Utilities
- deploy.sh
- VHost Creation Scripts
- loadGuilds.ts
- cart.test.ts
- ticket-bot/stats/StatsClient.tsx
- bot-control/route.ts
- Discord Statistics Integration
- ESLint Configuration
- Dependency Management Workflows
- GitHub Issue Templates
- CodeQL Security Analysis
- Deployment Workflows
- nextConfig.test.ts
- VHost Deletion Scripts
- Tailwind CSS Configuration
- contrast.test.ts
- Localization Route Testing
- fillCopy
- Tebex Statistics Script
- admin/coupons/route.ts
- LocaleLink.tsx
- productView.ts
- stripe/route.ts
- Documentation Assets
- routeGuards.test.ts
- index.tsx
- adminAreas.test.ts
- Operations
- schema.sql
- Development
- env/route.ts
- jsonLd.ts
- Sitemap Route
- ImagesArea.tsx
- absoluteUrl
- image-ingest.js
- giveawaySession.ts
- Transcript Service Terms
- adminNavLocked.test.ts
- [server]/sectionPage.tsx
- newsPopup.ts
- llms.ts
- [guildId]/route.ts
- images/page.tsx
- TranscriptsArea.tsx
- sponsors.ts
- reveal/route.ts
- Data Processing Agreement (AVV)
- Vereinbarung zur Auftragsverarbeitung (AVV)
- serverLang.ts
- api/images/route.ts
- query
- peds.js
- imageSyncCheck.ts
- db.ts
- sendMail
- image-pedshot-prepare.js
- images.ts
- pageSeo.ts
- tiers.ts
- image-sync-check.js
- items.js
- Data Collected by the Transcript Service
- Withdrawal Instructions
- Widerrufsbelehrung
- vehicles.js
- data/route.ts
- image-label-import.js
- Label-Generatoren
- ticket-bot/verify/VerifyClient.tsx
- overrides
- bot-vhost-create.sh
- msk-cron.sh
- loadSession.ts
- shopStats.ts
- giveaway/auth/callback/route.ts
- ticketbotStats.ts
- bot-vhost-delete.sh
- Pricing migration, 2026-09-19
- giveawayDb.ts
- adminImageFiles.test.ts
- a11yPreferences.test.ts
- labelImportScript.test.ts
- softNotFound.test.ts
- @fontsource-variable/source-sans-3
- stripe
- discordPermissions.test.ts
- zustand
- migrate-stats-ignored.js
- Admin dashboard
- 003-site-settings.sql
- GallerySearch
- adminApi.ts
- adminRequests.test.ts
- 004-sponsor-links.sql
- cn
- Features
- Datenbank-Migrationen
- dashboard/layout.tsx

## God Nodes (most connected - your core abstractions)
1. `cn()` - 122 edges
2. `getRequestLang()` - 106 edges
3. `Lang` - 104 edges
4. `useLang()` - 99 edges
5. `query()` - 90 edges
6. `publicPath()` - 77 edges
7. `Button` - 72 edges
8. `useAdminCopy()` - 71 edges
9. `LocaleLink()` - 65 edges
10. `fillCopy()` - 62 edges

## Surprising Connections (you probably didn't know these)
- `html()` --indirect_call--> `LangProvider()`  [INFERRED]
  tests/dashboardShell.test.ts → components/i18n/LangProvider.tsx
- `npm ci --no-audit im Deploy` --semantically_similar_to--> `Production-Tree-Only Audit Gate`  [INFERRED] [semantically similar]
  docs/DEPLOYMENT.md → .github/workflows/ci.yml
- `NotFound()` --calls--> `getRequestLang()`  [EXTRACTED]
  app/[lang]/(site)/not-found.tsx → lib/serverLang.ts
- `StatusBadge()` --calls--> `cn()`  [EXTRACTED]
  app/[lang]/(site)/tools/images/upload/UploadClient.tsx → lib/utils.ts
- `save()` --indirect_call--> `draft()`  [INFERRED]
  app/[lang]/admin/NewsPopupArea.tsx → tests/giveawayApi.test.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Payment providers: Tebex (shop MoR) + Stripe (Ticket Bot subscriptions)** — content_legal_entity_tebex, content_legal_entity_stripe, content_legal_imprint [EXTRACTED 0.85]
- **Tebex admin dashboard: Plugin API behind own Discord-ID permission gate + audit** — docs_admin_dashboard_plan, docs_admin_dashboard_permissions, docs_admin_dashboard_schema, docs_tebex_api_reference_plugin_api [EXTRACTED 0.90]
- **CI-Gate vor dem Deploy (fünf Jobs müssen grün sein)** — _github_workflows_ci_lint_job, _github_workflows_ci_typecheck_job, _github_workflows_ci_test_job, _github_workflows_ci_audit_job, _github_workflows_ci_build_job, docs_deployment_deploy_workflow [EXTRACTED 1.00]
- **Sicherheitsmodell der Deploy-Kette (Keys, ForceCommand, root-owned scripts)** — docs_deployment_forcecommand_action_key, docs_deployment_readonly_deploy_key_isolation, docs_deployment_permitrootlogin_warning, docs_deployment_vhost_scripts_root_ownership [EXTRACTED 1.00]
- **Umgang mit der dev-only brace-expansion-Advisory** — docs_deployment_npm_no_audit_rationale, docs_deployment_brace_expansion_advisory, docs_deployment_minimatch3_pin, docs_deployment_override_antipattern, _github_workflows_ci_production_tree_audit_gate [EXTRACTED 1.00]
- **Giveaway Bot data flow: collection, dashboard, public pages, retention** — content_legal_privacy_giveaway_bot_data, content_legal_privacy_giveaway_web_dashboard, content_legal_privacy_giveaway_public_results_page, content_legal_privacy_giveaway_stats_page, content_legal_privacy_giveaway_retention, content_legal_terms_server_operator_responsibility [EXTRACTED 1.00]
- **Hosted bot credential custody and deletion obligations** — content_legal_terms_hosted_bot_management, content_legal_terms_hosted_bot_credentials_access, content_legal_terms_hosting_termination, content_legal_privacy_hosted_bot_data [EXTRACTED 1.00]
- **Transcript Service subscription lifecycle (tier, Stripe, trial, downgrade, domain)** — content_legal_terms_subscription_tiers, content_legal_terms_stripe_billing, content_legal_terms_free_trial, content_legal_terms_cancellation_and_downgrade, content_legal_terms_custom_domain, content_legal_privacy_stripe_subscription_webhook [EXTRACTED 1.00]
- **CI/CD Pipeline (CI gates Deploy)** — github_workflows_deploy, github_workflows_dependency_review [INFERRED 0.75]
- **Contribution Governance Docs** — contributing, code_of_conduct, github_pull_request_template, github_issue_template_bug_report, github_issue_template_feature_request [INFERRED 0.75]

## Communities (192 total, 25 thin omitted)

### Community 0 - "legalForms.ts"
Cohesion: 0.10
Nodes (48): dynamic, POST(), dynamic, POST(), badRequest(), clientIpOrNull(), deliverReceipts(), mailLangFrom() (+40 more)

### Community 1 - "products.ts"
Cohesion: 0.08
Nodes (39): AdminPackage, Catalog(), ProductBuyBox(), Props, BuyOption, optionFor(), CartLine, cartLines() (+31 more)

### Community 2 - "getClientIp"
Cohesion: 0.20
Nodes (16): getBasketCreateAuth(), getTebexAuth, TEBEX_BASE, TEBEX_HEADERS, GET(), DELETE(), POST(), POST() (+8 more)

### Community 3 - "devDependencies"
Cohesion: 0.07
Nodes (27): eslint, eslint-config-next, devDependencies, eslint, eslint-config-next, postcss, tailwindcss, @tailwindcss/postcss (+19 more)

### Community 4 - "dashboard-host/route.ts"
Cohesion: 0.19
Nodes (23): dynamic, execAsync, POST(), runtime, DashboardHostError, execFileAsync, generateDashboardHost(), isGeneratedHost() (+15 more)

### Community 5 - "dependencies"
Cohesion: 0.07
Nodes (29): clsx, @fontsource-variable/archivo, mysql2, next-themes, nodemailer, dependencies, clsx, @fontsource-variable/archivo (+21 more)

### Community 6 - "Design System: MSK Scripts Shop"
Cohesion: 0.10
Nodes (21): Accessibility, Adding a colour, Adding an icon, Base (`components/ui`), Colour, Components, Contrast, Dashboards (`components/dashboard`) (+13 more)

### Community 7 - "ResourcesClient.tsx"
Cohesion: 0.06
Nodes (38): dynamic, GET(), FreeScriptsPage(), serverCounts(), ResourcesPage(), formatNum(), formatSigned(), ResourceCard() (+30 more)

### Community 8 - "TypeScript Configuration"
Cohesion: 0.07
Nodes (27): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, **/*.ts (+19 more)

### Community 9 - "routes.ts"
Cohesion: 0.07
Nodes (44): BLOCKED, QUERY_BLOCKED, robots(), LANGS, ProductIndex, productTarget, RETIRED_PRODUCTS, RetiredProduct (+36 more)

### Community 10 - "Header.tsx"
Cohesion: 0.10
Nodes (29): ServerSwitcher(), ServerSwitcherCopy, SwitcherServer, About(), Hero(), LanguageDropdown(), LanguageLinks(), languages (+21 more)

### Community 11 - "scripts/deploy.sh (Server Deploy Script)"
Cohesion: 0.11
Nodes (24): CI Job: Audit (production tree), CI Job: Build, CI Workflow (msk-shop), Dependabot Secret Fallback Placeholders, CI Job: Lint, Production-Tree-Only Audit Gate, CI Job: Test, CI Job: Typecheck (+16 more)

### Community 12 - "imageUploads.ts"
Cohesion: 0.11
Nodes (30): dynamic, GET, dynamic, failureResponse(), POST, categoryExists(), buildVariants(), trimAndPad() (+22 more)

### Community 13 - "Tebex API Reference (5 HTTP APIs)"
Cohesion: 0.15
Nodes (17): Moritz Kohm (data controller / licensor), Stripe Payments Europe, Ltd. (subscriptions), Tebex Limited (payment MoR, UK), Imprint (EN), Impressum (DE), 8-permission admin model + is_owner, Admin Dashboard Implementation Plan, Admin route auth pattern (authorizeAdmin → rate limit → Plugin call → writeAudit) (+9 more)

### Community 14 - "sitemap.ts"
Cohesion: 0.27
Nodes (9): GET(), revalidate, bothLanguages(), buildSitemapEntries(), escapeXml(), renderSitemapXml(), SITEMAP_STYLESHEET, SitemapEntry (+1 more)

### Community 15 - "ticketBotApi.ts"
Cohesion: 0.08
Nodes (44): launchFallback(), setupAddress(), confirmStop(), runAction(), runUpdate(), DashboardDomainCard(), call(), remove() (+36 more)

### Community 16 - "TemplatesArea.tsx"
Cohesion: 0.04
Nodes (109): PreviewPanel(), useGiveawayPreview(), FirstClickTag(), DeletionInfo, GiveawayActions(), act(), extend(), remove() (+101 more)

### Community 17 - "adminImages.ts"
Cohesion: 0.14
Nodes (28): DELETE, dynamic, moveFailure(), PATCH, ADMIN_IMAGE_FILTERS, AdminImage, AdminImageCategoryStat, AdminImageFilter (+20 more)

### Community 18 - "botDashboardProxy.ts"
Cohesion: 0.10
Nodes (34): dynamic, GET(), runtime, bounce(), DELETE, dynamic, GET, handle() (+26 more)

### Community 19 - "domain/route.ts"
Cohesion: 0.23
Nodes (18): activate(), DELETE(), dynamic, execAsync, gate(), PATCH(), pointsHere(), POST() (+10 more)

### Community 20 - "fivem/page.tsx"
Cohesion: 0.13
Nodes (25): AllAccessPage(), generateMetadata(), revalidate, subscription(), CataloguePage(), generateMetadata(), generateStaticParams(), isMarkedUnknown() (+17 more)

### Community 21 - "authorizeGuild"
Cohesion: 0.13
Nodes (22): execFileAsync, POST(), checkDns(), execFileAsync, POST(), checkDns(), execFileAsync, POST() (+14 more)

### Community 22 - "useLang"
Cohesion: 0.06
Nodes (54): BotAddress(), BotControl(), Msg, botIsDown(), BotStatus, botStatusLabel(), botStatusTone(), KNOWN (+46 more)

### Community 23 - "botProvision.ts"
Cohesion: 0.13
Nodes (35): POST(), dynamic, POST(), runtime, botDir(), allocateBotPort(), archiveName(), archivePath() (+27 more)

### Community 24 - "getRequestLang"
Cohesion: 0.08
Nodes (44): generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata(), generateMetadata(), dynamic, generateMetadata() (+36 more)

### Community 25 - "sponsorLink.ts"
Cohesion: 0.17
Nodes (20): GET(), decodeJson(), Env, GITHUB_LOGIN_RE, hmac(), newOAuthState(), readStateCookie(), safeEqual() (+12 more)

### Community 26 - "admin/page.tsx"
Cohesion: 0.16
Nodes (16): dynamic, GET(), AdminPage(), dynamic, metadata, AdminAuthResult, AdminTeamRow, authorizeAdmin() (+8 more)

### Community 27 - "giveawaySectionMetadata"
Cohesion: 0.13
Nodes (13): dynamic, generateMetadata(), dynamic, generateMetadata(), giveawaySectionMetadata(), GiveawaySectionPage(), sectionCopy(), dynamic (+5 more)

### Community 28 - "categories/[id]/page.tsx"
Cohesion: 0.16
Nodes (15): dynamic, GET, dynamic, GET, generateStaticParams(), revalidate, CATEGORY_SEO, categoriesTranslations (+7 more)

### Community 29 - "package.json"
Cohesion: 0.29
Nodes (6): engines, node, license, name, private, version

### Community 30 - "Footer.tsx"
Cohesion: 0.14
Nodes (12): Receipt, Scales, Footer(), footerColumns(), FooterLink, trustItems(), PaymentMarks(), hasClosingBand() (+4 more)

### Community 31 - "Tier"
Cohesion: 0.15
Nodes (15): GuildRow, GuildRow, GuildRow, GuildRow, ApiKeyRow, ShellServer, AccessState, API_KEY_FILTERS (+7 more)

### Community 32 - "NPM Scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, lint, start, test, test:coverage, test:watch (+1 more)

### Community 33 - "imagePipeline.ts"
Cohesion: 0.14
Nodes (16): ACCEPTED_INPUT_FORMATS, cdnRootPath(), copyVariants(), normaliseName(), PIPELINE_RULES, variantFiles(), Variants, writeVariants() (+8 more)

### Community 34 - "LangProvider.tsx"
Cohesion: 0.12
Nodes (24): CancellationClient(), Done, Done, ReportClient(), WithdrawalPage(), Done, WithdrawalClient(), FALLBACK (+16 more)

### Community 35 - "adminFixtures.ts"
Cohesion: 0.12
Nodes (18): ago(), auditRows, bans, coupon(), coupons, EMAILS, EUR, giftCards (+10 more)

### Community 36 - "helpers.ts"
Cohesion: 0.23
Nodes (9): POST, DELETE, dynamic, ownerFlag(), PATCH, TEAM_MANAGE, DbMember, serveAdminTeam() (+1 more)

### Community 37 - "Privacy Policy (EN)"
Cohesion: 0.22
Nodes (11): Datenschutzerklärung (DE), Ihre Rechte nach der DSGVO, Rechtsgrundlagen der Verarbeitung (Art. 6 DSGVO), GDPR Data Subject Rights (Art. 15-21), Language Preference Cookie (msk_lang), Legal Bases for Processing (Art. 6 GDPR), netcup GmbH Hosting and DPA, No Tracking, Analytics or Consent Banner (+3 more)

### Community 38 - "[name]/page.tsx"
Cohesion: 0.16
Nodes (14): formatBytes(), ImageDetailPage(), Params, revalidate, CategoryPage(), findCategory(), Params, revalidate (+6 more)

### Community 39 - "Hosted Bot Management Service"
Cohesion: 0.25
Nodes (9): Attachment Storage (Premium and Premium+), Hosted Bot Management Data and Access Control, Storage Period Table, Transcript Storage and Tier Retention, Operator Access to Hosted Bot Credentials, Hosted Bot Customer Responsibilities, Hosted Bot Management Service, Hosting Termination and 14-Day Deletion (+1 more)

### Community 40 - "Brand Identity Assets"
Cohesion: 0.36
Nodes (9): MSK Scripts Social/OpenGraph Banner, Dark Green Tech Brand Style (MSK green accent, mono labels), Discord Bots Offering, FiveM Resource Development (eyebrow claim), msk_core (product chip), msk_handcuffs (product chip), msk_vehiclekeys (product chip), Tagline: Scripts, Tools & Discord bots for servers that want more. (+1 more)

### Community 41 - "Stripe Reconciliation Script"
Cohesion: 0.31
Nodes (8): DRY_RUN, { execFile }, execFileAsync, isActiveStatus(), main(), mysql, { promisify }, resolveTierFromPrice()

### Community 42 - "giveawaySubPageMetadata"
Cohesion: 0.16
Nodes (10): dynamic, generateMetadata(), dynamic, generateMetadata(), GiveawaySubPage(), giveawaySubPageMetadata(), dynamic, generateMetadata() (+2 more)

### Community 43 - "Terms & Conditions (EN)"
Cohesion: 0.25
Nodes (8): CFX.re Account Requirement, Anwendbares Recht (Bundesrepublik Deutschland), Lizenzbedingungen (Einzelserver-Lizenz), Nutzungsbedingungen (DE), FiveM Asset Escrow System, Governing Law (Federal Republic of Germany), Single-Server License Terms, Terms & Conditions (EN)

### Community 44 - "tools/page.tsx"
Cohesion: 0.18
Nodes (18): imageSrc(), Tool(), ToolsPage(), FreeScripts(), Section(), TextLink(), imageSrc(), WebTools() (+10 more)

### Community 45 - "Giveaway Bot Marketing"
Cohesion: 0.46
Nodes (8): MSK Giveaway Bot Marketing Banner, Dark Green Tech Banner Visual Style, Discord.js v14 Tech Badge, MSK Scripts Brand Wordmark and M Logo, Multilingual Giveaways Claim, Prisma Tech Badge, MSK.GiveawayBot (Discord Giveaway Bot), Slash Commands and Modals Feature

### Community 46 - "File Cleanup Script"
Cohesion: 0.29
Nodes (7): { execFile }, execFileAsync, main(), mysql, path, { promisify }, { rm, readdir, stat }

### Community 47 - "i18n.ts"
Cohesion: 0.11
Nodes (27): Props, PaidTier, CreditCard, PackagePrice(), PriceSource, Props, ProductBrowser(), Props (+19 more)

### Community 48 - "bot-provision.js"
Cohesion: 0.14
Nodes (23): botDir, botReportsRunning(), clone(), configure(), connect(), { execFile }, execFileAsync, exists() (+15 more)

### Community 49 - "adminMask.ts"
Cohesion: 0.22
Nodes (16): AuditRow, dynamic, GET, maskedDetail(), dynamic, GET, EMAIL_KEYS, IP_KEYS (+8 more)

### Community 50 - "Subscription and SSL Terms"
Cohesion: 0.33
Nodes (7): Custom Domain: Certbot and Certificate Transparency, Cancellation and Downgrade, Custom Domain for Transcript Delivery, Abonnement und Zahlung (Stripe, Testphase), 14-Day Free Trial, Let's Encrypt SSL Certificate, Stripe Subscription Billing

### Community 51 - "MSK Scripts Shop"
Cohesion: 0.29
Nodes (7): Basket localStorage and sessionStorage, Data Collected by the Shop, Tebex Payment Processing (Shop), Discord ID and Membership Requirement, MSK Scripts Shop, Returns & Refunds (Digital Goods), Tebex Limited (Merchant of Record)

### Community 52 - "Ticket Bot Marketing"
Cohesion: 0.52
Nodes (7): Discord Ticket Bot Marketing Banner, Create Ticket Panel / Open Ticket Button, Ticket Status Workflow (In Progress / Resolved), Ticket Transcript / Support Ticket Card, Discord Ticket Bot (Product), MSK Dark Theme with Green Accent Visual Style, Tagline: Advanced, modular & open source

### Community 53 - "Kanbanly Project Management"
Cohesion: 0.43
Nodes (7): Workspaces, Boards and Cards with Labels, Due Dates and Assignments, Custom Package Banner Asset (public/), Dark Navy Background with Purple Accent Branding, Zum Dashboard Call-to-Action, Drag & Drop with Live Saving, Kanbanly Hero Banner, Kanbanly Project Management Tool

### Community 54 - "Kanbanly Brand Identity"
Cohesion: 0.33
Nodes (7): Kanbanly (Brand), Custom Package Brand Asset in public/, Indigo/Periwinkle Brand Color with White Tint Steps, Kanban Board Concept (3-Column Task Cards), Kanbanly Logo (Horizontal Lockup), Rounded-Square Kanban Grid Icon, Lowercase Bold Sans Wordmark 'kanbanly'

### Community 55 - "Application Forms Product"
Cohesion: 0.48
Nodes (7): Application Forms Product, MSK Dark Theme with Green Accent, Open Dashboard / Demo Form CTAs, Discord Bot Invite Integration, MSK Forms Hero Screenshot, Live Status Loop (Submitted / Picked up by a reviewer / Decision), Submission Status Card with Reviewer Note

### Community 56 - "Fuel System Script"
Cohesion: 0.52
Nodes (7): msk_fuel Marketing Banner, ESX Framework Support, Realistic Fuel Consumption, Refueling & Station Logic, MSK Scripts Brand Identity (green M monogram, dark theme), MSK.FUEL (msk_fuel), QBCore Framework Support, Vehicle System Category

### Community 57 - "Handcuffs Script"
Cohesion: 0.48
Nodes (7): msk_handcuffs Marketing Banner, ESX Framework Support Badge, MSK Scripts Brand Identity (green M logo, dark green gradient, mono type), msk_handcuffs (FiveM Roleplay Restraint Script), QBCore Framework Support Badge, Realistic Restraints, Escort & Struggle Mechanics, Roleplay System (eyebrow claim)

### Community 58 - "Ticket Bot Features"
Cohesion: 0.52
Nodes (7): MSK Ticket Bot Marketing Banner, MSK Scripts Green M Logo / Brand Style, HTML Transcripts, Multi-Category Support Tickets, MSK.TICKETBOT (Discord Ticket Bot), Discord.js v14, SQLite

### Community 59 - "Vehicle Keys Script"
Cohesion: 0.52
Nodes (7): msk_vehiclekeys Marketing Banner, ESX Framework Support, MSK Scripts Brand Identity (M Logo, Dark Green Palette), MSK.VEHICLEKEYS (msk_vehiclekeys), QBCore Framework Support, Secure Key Ownership: Lock, Share and Hotwire Vehicles, Vehicle System Category

### Community 60 - "Transcript Image Repair"
Cohesion: 0.38
Nodes (6): filenameFromUrl(), main(), mysql, parseArgs(), path, { readFile, writeFile }

### Community 61 - "Giveaway Bot Privacy"
Cohesion: 0.40
Nodes (6): Giveaway Bot: Detaillierte Verarbeitung, Data Collected by the Giveaway Bot, Giveaway Data Retention (Deleted on Bot Removal), Giveaway Dashboard Session Cookies, Anonymous Public Statistics Page, Giveaway Web Dashboard (Discord OAuth)

### Community 62 - "TicketBotLanding.tsx"
Cohesion: 0.06
Nodes (49): AboutPage(), BotCrossLink(), COMMAND_NAMES, GIVEAWAY_GITHUB_URL, GIVEAWAY_INVITE_URL, HUB_HREFS, Entry, ArrowRight (+41 more)

### Community 63 - "Core Framework Script"
Cohesion: 0.60
Nodes (6): msk_core Marketing Banner, Core Framework / Core Library Claim, ESX Framework Support, MSK Scripts Brand Identity (green M mark, dark theme), MSK.CORE (msk_core), QBCore Framework Support

### Community 64 - "Engine Toggle Script"
Cohesion: 0.53
Nodes (6): msk_enginetoggle Marketing Banner, ESX Framework Support, Manual Engine Control for Vehicle Roleplay, MSK Scripts Brand Identity (Green M Logo, Dark Theme), msk_enginetoggle (Vehicle System Script), QBCore Framework Support

### Community 65 - "Garage System Script"
Cohesion: 0.60
Nodes (6): msk_garage Marketing Banner, ESX Framework Support, Full Garage Management, MSK Scripts Brand Identity (M logo, dark green), MSK.GARAGE (msk_garage), Vehicle System / Persistent Vehicle Storage

### Community 66 - "sponsors.test.ts"
Cohesion: 0.15
Nodes (14): dynamic, GET(), NO_STORE, SponsorVerifyPage(), bearerMatches(), LinkPayload, parseSponsorStatus(), readSponsorConfig() (+6 more)

### Community 67 - "Vehicle Admin Tool"
Cohesion: 0.53
Nodes (6): msk_givevehicle Marketing Banner, MSK Scripts Brand Identity (M logo, green-on-dark), ESX Framework Support Badge, msk_givevehicle (FiveM Admin Tool), QBCore Framework Support Badge, Claim: Spawn & gift any vehicle to players in seconds

### Community 68 - "Documentation Branding"
Cohesion: 0.60
Nodes (6): API Reference, MSK.DOCS Official Documentation Banner, Dark Green Tech Visual Style (monospace uppercase, accent green), MSK.DOCS (docu.msk-scripts.de), MSK Scripts Brand Identity (green M monogram), Setup Guides & Configs

### Community 69 - "Health Check API"
Cohesion: 0.33
Nodes (4): dynamic, IncidentsResponse, SEVERITY, StatusResponse

### Community 70 - "publicImageApi.test.ts"
Cohesion: 0.17
Nodes (15): GET(), OPTIONS, revalidate, GET(), OPTIONS, revalidate, OPTIONS, getImage() (+7 more)

### Community 71 - "Codeberg Mirror Workflow"
Cohesion: 0.40
Nodes (5): Codeberg Mirror Secrets, Mirror Runs Only on Main and Tags, Mirror to Codeberg Workflow, Prune-Based Exact Mirror, Push to Codeberg Job

### Community 72 - "Kanbanly Marketing"
Cohesion: 0.70
Nodes (5): Kanbanly Marketing Banner (dark, 1200x630 OG-style), Kanban board glyph logo (indigo rounded tile, 3x4 card grid), Claim: Minimalistisches Kanban-Tool, DSGVO-konform, Kostenlos, Kanbanly (minimalist Kanban tool), Tagline: "Flow first. Build fast."

### Community 73 - "Visual Brand Identity"
Cohesion: 0.60
Nodes (5): Angular Geometric Monogram Style, MSK Green Accent Color Palette, MSK Scripts Brand Identity, MSK Scripts Logo (green M mark), Site Branding Asset (favicon, header, metadata)

### Community 74 - "Pastebin Service"
Cohesion: 0.60
Nodes (5): Paste Creation Form (Title + Content, 1 MB limit), MSK Dark Theme with Green Accent, MSK Paste (Self-hosted Pastebin), MSK Paste Screenshot, Syntax Highlighting

### Community 75 - "MSK Giveaway Bot"
Cohesion: 0.50
Nodes (4): Giveaway Bot Acceptable Use, MSK Giveaway Bot, Scope of Services, Server Operator Responsibility for Giveaways

### Community 76 - "MSK Scripts Shop (headless storefront)"
Cohesion: 0.19
Nodes (14): Code of Conduct (Contributor Covenant), Contributing Guide, Pull Request Template, Contribution Rights Assignment (CLA, § 5), MSK Source Available License (German version), MSK Source Available License (MSK-SAL v1.0), Protected Components (Verify System, Dashboard, Shop/Website Design), Server-side git deploy (CI-gated) (+6 more)

### Community 77 - "URL Shortener Marketing"
Cohesion: 0.67
Nodes (4): Dark Theme with MSK Green Accent Headline, MSK Shortener Hero Screenshot, Long URL Input Form Card, MSK URL Shortener (privacy-friendly, no signup)

### Community 78 - "images/upload/route.ts"
Cohesion: 0.14
Nodes (16): GET(), dynamic, dynamic, GET(), POST(), MAX_UPLOAD_BYTES, recentUploadCount(), uploadCategories() (+8 more)

### Community 79 - "Code Coverage CI"
Cohesion: 0.67
Nodes (3): Code Coverage Workflow, Coverage Job, Same-Repo-Only Coverage Upload Guard

### Community 81 - "deploy.sh"
Cohesion: 0.70
Nodes (4): db(), env_value(), run_as_app_user(), deploy.sh script

### Community 87 - "loadGuilds.ts"
Cohesion: 0.14
Nodes (21): dynamic, GET, GET(), DashboardGuild, GuildRow, loadTicketBotGuilds, isRecheckState(), RECHECK_COOKIE (+13 more)

### Community 88 - "cart.test.ts"
Cohesion: 0.08
Nodes (38): CartPage(), ShopSignIn(), CartDrawer(), CartLineList(), CartSummary(), CouponField(), ShoppingBag, SalePriceFetcher() (+30 more)

### Community 90 - "ticket-bot/stats/StatsClient.tsx"
Cohesion: 0.29
Nodes (11): StatsClient(), StatsClient(), TIER_ITEMS, Breakdown(), BreakdownItem, Figure, FigureList(), formatNum() (+3 more)

### Community 91 - "bot-control/route.ts"
Cohesion: 0.24
Nodes (12): ALLOWED_ACTIONS, authHosted(), botDir(), execAsync, GET(), POST(), authHosted(), GET() (+4 more)

### Community 98 - "nextConfig.test.ts"
Cohesion: 0.40
Nodes (3): nextConfig, nextConfig, require

### Community 101 - "contrast.test.ts"
Cohesion: 0.14
Nodes (14): channels(), contrast(), CSS, dark, light, linear(), LINES_ONLY, luminance() (+6 more)

### Community 102 - "Localization Route Testing"
Cohesion: 0.50
Nodes (4): ALLE, DARF_NEXT_LINK, dateien(), WURZELN

### Community 103 - "fillCopy"
Cohesion: 0.04
Nodes (90): addTeamMember(), AdminRequestError, createBan(), createCoupon(), createGiftCard(), decideUpload(), deleteCoupon(), deleteImage() (+82 more)

### Community 104 - "Tebex Statistics Script"
Cohesion: 0.43
Nodes (6): aggregate(), DRY_RUN, fetchAllPayments(), log(), main(), mysql

### Community 105 - "admin/coupons/route.ts"
Cohesion: 0.27
Nodes (11): dynamic, GET, countCouponStates(), CouponExpiry, CouponLike, couponState, isCouponActive(), isTrue() (+3 more)

### Community 106 - "LocaleLink.tsx"
Cohesion: 0.11
Nodes (20): AccountPage(), botSessions(), dynamic, CheckoutContent(), FormState, messageFor(), StatusBadge(), T (+12 more)

### Community 107 - "productView.ts"
Cohesion: 0.11
Nodes (36): CategoryPage(), cheapestScript(), scripts(), CaretRight, ProductPage(), Props, buyOptions(), ProductCopy (+28 more)

### Community 108 - "stripe/route.ts"
Cohesion: 0.11
Nodes (38): applySubscription(), downgradeGuild(), GuildIdRow, GuildNameRow, handleTrialWillEnd(), POST(), resolveInvoiceSubscriptionId(), sendOrderConfirmation() (+30 more)

### Community 112 - "routeGuards.test.ts"
Cohesion: 0.16
Nodes (10): API_DIR, DB_MODULES, DB_ROUTES, GUARDS, key(), LIB_DIR, LIB_SOURCES, libImports() (+2 more)

### Community 113 - "index.tsx"
Cohesion: 0.03
Nodes (85): ICONS, GiveawayDataContext, ICONS, Guild, dynamic, ICONS, TicketBotShell(), dynamic (+77 more)

### Community 114 - "adminAreas.test.ts"
Cohesion: 0.09
Nodes (31): dynamic, GET, STATUSES, dynamic, GET, dynamic, GET, dynamic (+23 more)

### Community 115 - "Operations"
Cohesion: 0.22
Nodes (8): CI/CD, auto deploy, Manual Installation, Operations, Required GitHub Secrets, Requirements, Steps, Troubleshooting, Updating (manual)

### Community 116 - "schema.sql"
Cohesion: 0.12
Nodes (19): giveaway_results, msk_admin_audit, msk_admin_team, msk_cancellations, msk_content_reports, msk_image_categories, msk_image_uploads, msk_images (+11 more)

### Community 117 - "Development"
Cohesion: 0.22
Nodes (9): Configuration, Database, Design and styling, Development, Migrations, Products, Project Structure, Security (+1 more)

### Community 118 - "env/route.ts"
Cohesion: 0.33
Nodes (11): dynamic, GET(), runtime, botEnvPath(), parseEnv(), patchBotEnv(), quote(), readBotEnv() (+3 more)

### Community 119 - "jsonLd.ts"
Cohesion: 0.07
Nodes (42): generateMetadata(), GiveawayPage(), generateMetadata(), TicketBotComparePage(), generateMetadata(), TicketBotPage(), SiteLayout(), GiveawayLanding() (+34 more)

### Community 121 - "ImagesArea.tsx"
Cohesion: 0.04
Nodes (136): LockedArea(), ADMIN_URL, ADMIN_GUIDE_URL, AreaHeader(), AreaLoad(), Catalog, CatalogItem, ChipOption (+128 more)

### Community 123 - "absoluteUrl"
Cohesion: 0.31
Nodes (9): GET(), returnUrl(), softwareApplicationJsonLd(), absoluteUrl(), siteUrl(), grantSponsorRole(), LinkRow, SponsorLink (+1 more)

### Community 124 - "image-ingest.js"
Cohesion: 0.19
Nodes (16): buildVariants(), CATEGORY_RULES, crypto, fs, main(), mysql, normaliseName(), parseArgs() (+8 more)

### Community 125 - "giveawaySession.ts"
Cohesion: 0.13
Nodes (16): POST(), BotGuild, dynamic, GiveawayVerifyPage(), metadata, VerifyClient(), Envelope, getSecret() (+8 more)

### Community 126 - "Transcript Service Terms"
Cohesion: 0.29
Nodes (8): Public Giveaway Results Page, In-Memory IP Rate Limiting, Transcript Service API Key, Limitation of Liability, Public Transcript URLs (UUID, unlisted), No Guaranteed Uptime / SLA, MSK Ticket Bot Transcript Service, Transcript Content and Responsibility

### Community 127 - "adminNavLocked.test.ts"
Cohesion: 0.09
Nodes (37): dynamic, GET, POST, TeamRow, AdminArea(), AdminClient(), signOut(), AdminShell() (+29 more)

### Community 128 - "[server]/sectionPage.tsx"
Cohesion: 0.08
Nodes (27): PlansLink(), loadTicketBotServer(), dynamic, metadata, TicketBotDashboardEntry(), dynamic, generateMetadata(), dynamic (+19 more)

### Community 129 - "newsPopup.ts"
Cohesion: 0.23
Nodes (12): dynamic, GET, PUT, isAllowedHref(), NEWS_POPUP_DEFAULT, NEWS_POPUP_LIMITS, NewsPopupButton, parseButton() (+4 more)

### Community 130 - "llms.ts"
Cohesion: 0.30
Nodes (9): GET(), revalidate, botLandingEntries(), entry(), LANG, page(), renderLlmsTxt(), section() (+1 more)

### Community 131 - "[guildId]/route.ts"
Cohesion: 0.12
Nodes (18): DetailRow, dynamic, ExistingRow, GET, HostingJobRow, PATCH, StorageRow, VALID_TIERS (+10 more)

### Community 132 - "images/page.tsx"
Cohesion: 0.18
Nodes (10): formatCount(), ImagesPage(), revalidate, ImageSquare, CategoryCard(), Card, CardProps, cdnBase() (+2 more)

### Community 133 - "TranscriptsArea.tsx"
Cohesion: 0.11
Nodes (38): apiKeyColumns(), ApiKeyDetailsDialog(), auditColumns(), banColumns(), ImageFiguresView(), paymentColumns(), UploadCard(), EmbedCard() (+30 more)

### Community 134 - "sponsors.ts"
Cohesion: 0.21
Nodes (12): better(), currentSponsors(), evaluateSponsorships(), fetchSponsorships(), GraphQlPage, MIN_PRICE_USD, ONE_TIME_DAYS, parseDate() (+4 more)

### Community 135 - "reveal/route.ts"
Cohesion: 0.12
Nodes (20): dynamic, loadValue(), NO_STORE, POST, text(), parseRevealRequest(), REVEAL_FIELDS, REVEAL_KINDS (+12 more)

### Community 136 - "Data Processing Agreement (AVV)"
Cohesion: 0.17
Nodes (11): 10. Liability and final provisions, 1. Subject matter and duration, 2. Nature and purpose of the processing, categories of data, data subjects, 3. Instructions, 4. Obligations of MSK Scripts, 5. Obligations of the controller, 6. Technical and organisational measures (Art. 32 GDPR), 7. Sub-processors (+3 more)

### Community 137 - "Vereinbarung zur Auftragsverarbeitung (AVV)"
Cohesion: 0.17
Nodes (11): 10. Haftung und Schlussbestimmungen, 1. Gegenstand und Dauer, 2. Art und Zweck der Verarbeitung, Datenkategorien, Betroffene, 3. Weisungen, 4. Pflichten von MSK Scripts, 5. Pflichten des Auftraggebers, 6. Technische und organisatorische Maßnahmen (Art. 32 DSGVO), 7. Unterauftragsverarbeiter (+3 more)

### Community 138 - "serverLang.ts"
Cohesion: 0.07
Nodes (38): authorized(), POST(), ResultRow, WinnerIn, generateMetadata(), RootLayout(), siteMetadata, viewport (+30 more)

### Community 139 - "api/images/route.ts"
Cohesion: 0.25
Nodes (9): GET(), revalidate, escapeXml(), GET(), revalidate, categoryExists(), DEFAULT_PER_PAGE, listImages() (+1 more)

### Community 140 - "query"
Cohesion: 0.13
Nodes (25): dynamic, POST(), runtime, AttachmentInput, checkRateLimit(), isValidGuild(), POST(), RateLimitRow (+17 more)

### Community 141 - "peds.js"
Cohesion: 0.20
Nodes (10): ALTER, dump, fs, GESCHLECHT_AUS_TYP, GRUPPE, [quelle, ziel], raus, ROLLE (+2 more)

### Community 142 - "imageSyncCheck.ts"
Cohesion: 0.32
Nodes (7): GET, cdnRoot(), DERIVATIVES, listFiles(), runSyncCheck(), SyncCheckCategory, SyncCheckResult

### Community 143 - "db.ts"
Cohesion: 0.11
Nodes (26): dynamic, GET(), GET(), dynamic, extractApiKey(), GET(), GuildRow, UrlRow (+18 more)

### Community 144 - "sendMail"
Cohesion: 0.27
Nodes (9): forLog(), getTransporter(), MailConfig, mailConfigFromEnv(), MailMessage, sendMail(), capture(), CR (+1 more)

### Community 145 - "image-pedshot-prepare.js"
Cohesion: 0.36
Nodes (8): fs, fuelleLoecher(), groesstenBereichBehalten(), main(), maskiere(), parseArgs(), path, sharp

### Community 146 - "images.ts"
Cohesion: 0.15
Nodes (16): generateMetadata(), ImageCard(), booleanTerms(), IMAGE_DESCRIPTION_MAX, IMAGE_TITLE_MAX, ImageCategory, imageDescription(), ImageListResult (+8 more)

### Community 147 - "pageSeo.ts"
Cohesion: 0.16
Nodes (20): DpaPage(), ImprintPage(), PrivacyPage(), TermsPage(), WithdrawalPage(), LegalContent(), Props, EN (+12 more)

### Community 148 - "tiers.ts"
Cohesion: 0.08
Nodes (32): DomainsArea(), OrderSummary(), TranscriptItem, HomePage(), BotsOverview(), prefetch(), TicketBotLanding(), mb() (+24 more)

### Community 149 - "image-sync-check.js"
Cohesion: 0.33
Nodes (6): DERIVATIVES, fs, listFiles(), main(), mysql, path

### Community 150 - "items.js"
Cohesion: 0.29
Nodes (6): fs, LABELS, namen, raus, TAGS, TAGS_ZU_LABELS

### Community 151 - "Data Collected by the Transcript Service"
Cohesion: 0.33
Nodes (6): Discord OAuth Verification and Guild Record, Ticket Bot Session Cookies, Stripe Payments Europe, Ltd., Stripe Subscription Webhook, Third Country Transfers (UK Adequacy, SCCs), Data Collected by the Transcript Service

### Community 152 - "Withdrawal Instructions"
Cohesion: 0.33
Nodes (5): Additional notes, Consequences of withdrawal, Model withdrawal form, Right of withdrawal, Withdrawal Instructions

### Community 153 - "Widerrufsbelehrung"
Cohesion: 0.33
Nodes (5): Ergänzende Hinweise, Folgen des Widerrufs, Muster-Widerrufsformular, Widerrufsbelehrung, Widerrufsrecht

### Community 154 - "vehicles.js"
Cohesion: 0.33
Nodes (5): dump, fs, path, [quelle, ziel], raus

### Community 155 - "data/route.ts"
Cohesion: 0.13
Nodes (24): ACTION_PATH, OWNER_ACTIONS, POST(), ALLOWED, GET(), GwListItem, HISTORY_DAYS, KIND_PATH (+16 more)

### Community 156 - "image-label-import.js"
Cohesion: 0.50
Nodes (4): fs, main(), mysql, toTagList()

### Community 157 - "Label-Generatoren"
Cohesion: 0.40
Nodes (4): Die Quellen, Label-Generatoren, Warum sie hier liegen, Was der Import garantiert

### Community 158 - "ticket-bot/verify/VerifyClient.tsx"
Cohesion: 0.22
Nodes (6): Props, StepIndicator(), TIER_LABELS, Copy, translations, VerifySession

### Community 159 - "overrides"
Cohesion: 0.20
Nodes (10): minimatch, minimatch, overrides, eslint, @eslint/config-array, js-yaml, postcss, sharp (+2 more)

### Community 162 - "loadSession.ts"
Cohesion: 0.60
Nodes (3): loadGiveawaySession, dynamic, GiveawayPanelLayout()

### Community 163 - "shopStats.ts"
Cohesion: 0.25
Nodes (3): Row, ShopStats, queryOne

### Community 164 - "giveaway/auth/callback/route.ts"
Cohesion: 0.24
Nodes (11): GET(), fetchGuildMemberRoles(), fetchUserGuilds(), RawGuild, UserGuilds, canManageGuild(), resolveManagerGuilds(), SettingsRow (+3 more)

### Community 165 - "ticketbotStats.ts"
Cohesion: 0.24
Nodes (9): dynamic, GET(), StatsPage(), CountRow, EMPTY_STATS, loadTicketbotStats(), Stats, TierRow (+1 more)

### Community 168 - "Pricing migration, 2026-09-19"
Cohesion: 0.20
Nodes (9): 1. Before anything else: find guilds that would lose hosting, 2. Stripe: six prices, created 2026-09-19, 3. The three old prices are still active, 4. Server: `.env.local`, 5. Deploy and check, Pricing migration, 2026-09-19, Status, What changed in the code (+1 more)

### Community 169 - "giveawayDb.ts"
Cohesion: 0.14
Nodes (15): dynamic, GET(), GiveawayStatsPage(), MAX_PREPARED_STATEMENTS, getGiveawayPool(), giveawayQuery(), giveawayQueryOne(), CountRow (+7 more)

### Community 170 - "adminImageFiles.test.ts"
Cohesion: 0.25
Nodes (4): CATEGORIES, mQuery, mQueryOne, Row

### Community 176 - "discordPermissions.test.ts"
Cohesion: 0.38
Nodes (4): ADMINISTRATOR, MANAGE_GUILD, SEND_MESSAGES, VIEW_CHANNEL

### Community 179 - "migrate-stats-ignored.js"
Cohesion: 0.50
Nodes (4): APPLY, main(), mysql, parseKeys()

### Community 180 - "Admin dashboard"
Cohesion: 0.12
Nodes (16): Access and permissions, Admin dashboard, API keys, Audit log, Bans, Coupons, Gift cards, Images (+8 more)

### Community 185 - "GallerySearch"
Cohesion: 0.83
Nodes (4): GallerySearch(), clear(), navigate(), onChange()

### Community 186 - "adminApi.ts"
Cohesion: 0.09
Nodes (36): dynamic, GET, POST, DELETE, dynamic, DELETE, dynamic, PUT (+28 more)

### Community 189 - "cn"
Cohesion: 0.04
Nodes (124): embedColor(), inline(), MarkupNode, parseMarkup(), TOKEN, BUTTON_STYLE, DiscordText(), JoinButton() (+116 more)

### Community 192 - "Features"
Cohesion: 0.67
Nodes (3): Features, Features, Tiers (`lib/tiers.ts`)

### Community 194 - "Datenbank-Migrationen"
Cohesion: 0.67
Nodes (3): Datenbank-Migrationen, Regeln, Verhältnis zu `database/schema.sql`

## Knowledge Gaps
- **892 isolated node(s):** `dynamic`, `Done`, `dynamic`, `ResultRow`, `Winner` (+887 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `query()` connect `query` to `legalForms.ts`, `newsPopup.ts`, `[guildId]/route.ts`, `dashboard-host/route.ts`, `reveal/route.ts`, `serverLang.ts`, `imageUploads.ts`, `imageSyncCheck.ts`, `db.ts`, `adminImages.ts`, `images.ts`, `domain/route.ts`, `authorizeGuild`, `botProvision.ts`, `admin/page.tsx`, `data/route.ts`, `imagePipeline.ts`, `helpers.ts`, `ticketbotStats.ts`, `adminImageFiles.test.ts`, `adminMask.ts`, `adminApi.ts`, `sponsors.test.ts`, `publicImageApi.test.ts`, `loadGuilds.ts`, `stripe/route.ts`, `adminAreas.test.ts`, `absoluteUrl`, `adminNavLocked.test.ts`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Why does `Lang` connect `i18n.ts` to `[server]/sectionPage.tsx`, `products.ts`, `TranscriptsArea.tsx`, `ResourcesClient.tsx`, `routes.ts`, `Header.tsx`, `serverLang.ts`, `TemplatesArea.tsx`, `images.ts`, `pageSeo.ts`, `tiers.ts`, `useLang`, `categories/[id]/page.tsx`, `Footer.tsx`, `loadSession.ts`, `LangProvider.tsx`, `[name]/page.tsx`, `tools/page.tsx`, `cn`, `TicketBotLanding.tsx`, `loadGuilds.ts`, `cart.test.ts`, `ticket-bot/stats/StatsClient.tsx`, `fillCopy`, `LocaleLink.tsx`, `productView.ts`, `index.tsx`, `jsonLd.ts`, `ImagesArea.tsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Why does `publicPath()` connect `getRequestLang` to `[server]/sectionPage.tsx`, `getClientIp`, `llms.ts`, `routes.ts`, `serverLang.ts`, `TemplatesArea.tsx`, `botDashboardProxy.ts`, `fivem/page.tsx`, `authorizeGuild`, `tiers.ts`, `sponsorLink.ts`, `admin/page.tsx`, `giveawaySectionMetadata`, `data/route.ts`, `categories/[id]/page.tsx`, `loadSession.ts`, `LangProvider.tsx`, `giveaway/auth/callback/route.ts`, `[name]/page.tsx`, `tools/page.tsx`, `TicketBotLanding.tsx`, `images/upload/route.ts`, `loadGuilds.ts`, `productView.ts`, `stripe/route.ts`, `jsonLd.ts`, `absoluteUrl`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **What connects `dynamic`, `Done`, `dynamic` to the rest of the system?**
  _892 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `legalForms.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10437710437710437 - nodes in this community are weakly interconnected._
- **Should `products.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08140610545790934 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._