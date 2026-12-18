// Loaded with `node -r` in front of scripts/stripe-reconcile.js: replaces the
// Stripe SDK and the database with in-memory stand-ins and prints every SQL
// statement as one JSON line. Data comes from RECONCILE_FIXTURE.
const Module = module.constructor
const fixture = JSON.parse(process.env.RECONCILE_FIXTURE)
const load = Module._load

const stripe = () => ({
  subscriptions: { list: () => (async function* () { yield* fixture.subscriptions })() },
})
const mysql = {
  createPool: () => ({
    execute: async (sql, params) => {
      if (/^\s*SELECT/.test(sql)) return [fixture.guilds]
      console.log('SQL ' + JSON.stringify({ sql, params }))
      return [{ affectedRows: 1 }]
    },
    end: async () => {},
  }),
}

Module._load = function (request, ...rest) {
  if (request === 'stripe') return stripe
  if (request === 'mysql2/promise') return mysql
  return load.call(this, request, ...rest)
}
