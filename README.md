# Ashvini Insurance Services

Public motor-insurance enquiry website for Ashvini Insurance Services, Jabalpur, Madhya Pradesh.

## Current website
- Responsive public landing page
- New policy, renewal and claim-assistance information
- Vehicle category coverage
- Click-to-call and WhatsApp enquiry form
- Turtlemint partner attribution (as authorised by the business owner)

## Deploy with GitHub Pages
1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then Save.
4. Wait for GitHub Pages to publish the site.

Expected URL: https://ashvinirajak.github.io/ashvini-insurance-services/

## Important privacy and security status
This first release is a public enquiry website only. The enquiry form opens WhatsApp and does not store customer data on this website. Do not upload policy PDFs, identity documents, phone lists, or customer records to this public repository.

The private customer/admin portal uses Supabase Auth, private Storage, and row-level security. Customers can submit PDF/JPG/PNG documents through `upload.html`; uploads are stored privately and visible to authorised staff in the Admin Portal → Customer Uploads. The public form calls a server-side Edge Function; no service-role/secret key is placed in browser code. Never put a Supabase service-role/secret key in browser code.

## Business details
- Business: Ashvini Insurance Services
- Phone: 8349730495
- Location: Jabalpur, Madhya Pradesh
- Partner attribution: Authorised Turtlemint Partner

Review all business details and insurer/partner wording before public promotion. Insurance availability, premiums, issuance and claims are subject to insurer terms and applicable regulations.
