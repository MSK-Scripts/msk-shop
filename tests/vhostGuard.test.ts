import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * scripts/vhost-guard.sh decides whether a vhost script may write the config
 * for a name. The scripts run as root, so this is the last check before an
 * existing site of this server would be overwritten.
 */

// `bash` on Windows can be the WSL launcher, which does not see these paths.
const GIT_BASH = 'C:/Program Files/Git/bin/bash.exe'
const BASH = process.platform === 'win32' ? GIT_BASH : 'bash'
const usable = process.platform !== 'win32' || existsSync(GIT_BASH)

const GUILD = '123456789012345678'
const MARKER = `custom-${GUILD}-error.log`
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'vhost-guard-')).replaceAll('\\', '/')
  mkdirSync(`${dir}/sites-available`)
  mkdirSync(`${dir}/sites-enabled`)
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

/** Enabled sites are symlinks on the server; a copy behaves the same here. */
function site(file: string, content: string) {
  writeFileSync(`${dir}/sites-available/${file}`, content)
  writeFileSync(`${dir}/sites-enabled/${file}`, content)
}

function isFree(host: string, marker = MARKER, prelude = ''): boolean {
  // The script comes in over stdin and the paths as its arguments, so no path
  // ever becomes part of a command line.
  const run = spawnSync(BASH, ['-s', '--', dir, host, marker], {
    cwd: process.cwd(),
    input: `set -euo pipefail; ${prelude} source scripts/vhost-guard.sh; assert_vhost_free "$1" "$2" "$3"\n`,
    encoding: 'utf8',
  })
  expect([0, 30]).toContain(run.status)
  return run.status === 0
}

describe.skipIf(!usable)('assert_vhost_free', () => {
  it('allows a name nobody serves, also without any site enabled', () => {
    expect(isFree('tickets.example.com')).toBe(true)
    site('shop.conf', 'ServerName www.example.org\n')
    expect(isFree('tickets.example.com')).toBe(true)
  })

  it('allows rewriting the own vhost', () => {
    site('tickets.example.com.conf', `ServerName tickets.example.com\nErrorLog \${APACHE_LOG_DIR}/${MARKER}\n`)
    expect(isFree('tickets.example.com')).toBe(true)
  })

  it('refuses the file of another guild, even if its id only starts the same', () => {
    site('tickets.example.com.conf', 'ServerName tickets.example.com\nErrorLog x/custom-1234567890123456789-error.log\n')
    expect(isFree('tickets.example.com')).toBe(false)
  })

  it('refuses a file this script did not write, enabled or not', () => {
    writeFileSync(`${dir}/sites-available/cloud.example.org.conf`, 'ServerName cloud.example.org\n')
    expect(isFree('cloud.example.org')).toBe(false)
  })

  it.each([
    ['ServerName', 'ServerName www.example.org'],
    ['another case', '    servername WWW.Example.ORG'],
    ['scheme and port', 'ServerName https://www.example.org:443'],
    ['one of several aliases', 'ServerName example.org\n  ServerAlias a.example.org www.example.org'],
    ['CRLF', 'ServerName www.example.org\r'],
    ['double quotes', 'ServerName "www.example.org"'],
    ['single quotes', "ServerName 'www.example.org'"],
    ['a continued line', 'ServerAlias a.example.org \\\n    www.example.org'],
    ['a continued line with CRLF', 'ServerAlias \\\r\n  b.example.org \\\r\n  www.example.org\r'],
    ['a continued last line', 'ServerAlias www.example.org \\'],
  ])('refuses a name served from a differently named file (%s)', (_label, content) => {
    site('main-site_ssl.conf', `${content}\n`)
    expect(isFree('www.example.org')).toBe(false)
  })

  it('refuses when a config could not be read through', () => {
    site('main.conf', 'ServerName www.example.org\n')
    expect(isFree('tickets.example.com', MARKER, 'awk() { return 2; };')).toBe(false)
  })

  it('skips a folder among the enabled sites', () => {
    mkdirSync(`${dir}/sites-enabled/backup`)
    expect(isFree('tickets.example.com')).toBe(true)
  })

  it('ignores comments and names that only contain the host', () => {
    site('main.conf', '# ServerName tickets.example.com\n# ServerAlias \\\n  tickets.example.com\nServerName my-tickets.example.com\nServerAlias tickets.example.com.au\n')
    expect(isFree('tickets.example.com')).toBe(true)
  })
})

describe('the vhost scripts', () => {
  it.each(['vhost-create.sh', 'bot-vhost-create.sh'])('%s checks before it writes the config', (name) => {
    const src = readFileSync(join(process.cwd(), 'scripts', name), 'utf8')
    const guard = src.indexOf('assert_vhost_free /etc/apache2')
    expect(guard).toBeGreaterThan(-1)
    expect(guard).toBeLessThan(src.indexOf('cat > "$VHOST_FILE"'))
  })

  // Both delete the certificate of the name as well, which another site may be
  // using from a config file with a different name.
  it.each(['vhost-delete.sh', 'bot-vhost-delete.sh'])('%s checks before it removes anything', (name) => {
    const src = readFileSync(join(process.cwd(), 'scripts', name), 'utf8')
    const guard = src.indexOf('assert_vhost_free /etc/apache2')
    expect(guard).toBeGreaterThan(-1)
    expect(guard).toBeLessThan(src.indexOf('a2dissite "$'))
    expect(guard).toBeLessThan(src.indexOf('certbot delete'))
  })

  it('vhost-delete.sh accepts the transcript vhost of any guild, but no dashboard', () => {
    const src = readFileSync(join(process.cwd(), 'scripts/vhost-delete.sh'), 'utf8')
    const marker = src.match(/assert_vhost_free \/etc\/apache2 "\$DOMAIN" '([^']+)'/)![1]
    expect(`ErrorLog  \${APACHE_LOG_DIR}/custom-${GUILD}-error.log`).toContain(marker)
    expect('ErrorLog  ${APACHE_LOG_DIR}/botdash-a.example.com-error.log').not.toContain(marker)
  })

  it('both vhosts of bot-vhost-create.sh name the log the guard looks for', () => {
    const src = readFileSync(join(process.cwd(), 'scripts/bot-vhost-create.sh'), 'utf8')
    expect(src.match(/ErrorLog\s+\\\$\{APACHE_LOG_DIR\}\/botdash-\$HOST-error\.log/g)).toHaveLength(2)
  })

  // The guard recognises the own file by this line, so a run that died between
  // the temporary and the final vhost must leave it behind as well.
  it('both vhosts of vhost-create.sh name the log the guard looks for', () => {
    const src = readFileSync(join(process.cwd(), 'scripts/vhost-create.sh'), 'utf8')
    expect(src.match(/ErrorLog\s+\\\$\{APACHE_LOG_DIR\}\/custom-\$GUILD_ID-error\.log/g)).toHaveLength(2)
  })
})
