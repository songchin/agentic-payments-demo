/**
 * Generates two fresh wallets (buyer + merchant) for testnet use.
 * Run once: node setup-wallets.js
 * Then fund the buyer address with Base Sepolia USDC at https://faucet.circle.com
 */
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

const buyerKey  = generatePrivateKey()
const buyerAcct = privateKeyToAccount(buyerKey)

const merchantKey  = generatePrivateKey()
const merchantAcct = privateKeyToAccount(merchantKey)

console.log('\n🪨 Wallet Setup\n')
console.log('Add these to server/.env:\n')
console.log(`BUYER_PRIVATE_KEY=${buyerKey}`)
console.log(`MERCHANT_PRIVATE_KEY=${merchantKey}`)
console.log()
console.log('Wallet addresses:')
console.log(`  Buyer:    ${buyerAcct.address}`)
console.log(`  Merchant: ${merchantAcct.address}`)
console.log()
console.log('Next steps:')
console.log('  1. Fund Buyer with Base Sepolia USDC → https://faucet.circle.com')
console.log('  2. Fund Buyer with Base Sepolia ETH for gas → https://www.alchemy.com/faucets/base-sepolia')
console.log('  3. Run: npm start')
