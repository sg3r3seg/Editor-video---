# CLIPS STUDIO — Subscription & Billing Integration

## Current implementation
- Public plans are served by `GET /api/subscription/plans`.
- An authenticated user saves a selected plan with `POST /api/subscription/select` and JSON body `{"planId":"starter|creator|pro"}`.
- The selection is stored on the account as `subscription.pendingPlanId`.
- Selecting a plan does **not** charge the user and does **not** activate paid access.
- The server only permits installation of subscription plugins when the account has an `active` subscription and the plan includes that plugin.
- Current plugin minimums: `motion-clips` = STARTER; `subtitles-clips` = CREATOR. PRO inherits both and advertises upcoming tools as “בקרוב”.

## Payment provider hookup
When the provider is selected:
1. Create a checkout/session on the server only. Read the authenticated account and its `pendingPlanId`; never trust a plan price supplied by the browser.
2. Pass the account user ID and plan ID as provider metadata.
3. On the provider's verified recurring-payment webhook, resolve the account by metadata and update it with `auth.updateUser(userId, fn)` from `lib/auth.js`.
4. Set a server-owned subscription record, for example:
   ```js
   user.subscription = {
     planId: 'creator',
     status: 'active',
     provider: 'YOUR_PROVIDER',
     externalSubscriptionId: 'PROVIDER_SUBSCRIPTION_ID',
     activatedAt: Date.now(),
     currentPeriodEnd: PERIOD_END_TIMESTAMP
   };
   ```
5. On failed payment, cancellation, refund, or period end, update the server-side status based on verified provider events. Do not expose an endpoint that lets a browser set `status: 'active'`.

## Important
Webhook signature validation, checkout creation, recurring billing, taxes, invoices and cancellation are not implemented. Until they are added, plan selection is only a saved pending choice.
