# Ajo Fiber

Rotating savings circles (ajo) for Nigerian market traders and small businesses, powered by Fiber Network on Nervos CKB.

## Problem
Market traders in Nigeria rely on informal rotating savings groups (ajo/esusu). These groups are useful but often suffer from:
- Lack of transparency
- Delayed or missed contributions
- High trust requirements
- No automatic payouts

## Solution
Ajo Fiber brings these circles on-chain using Fiber Network:
- Members contribute a fixed amount each round via fast, low-cost Fiber payments (RUSD)
- The pot is automatically paid to the scheduled member
- Full history and payout schedule are visible to everyone
- Built for mobile use by traders

## Current Status
- Working frontend demo
- Fiber + RUSD integration layer (invoice creation and payment flow)
- Ready for real Fiber WASM node connection

## Tech
- React + TypeScript + Vite
- Fiber Network (payment channels on CKB)
- RUSD stablecoin

## Run locally
```bash
npm install
npm run dev