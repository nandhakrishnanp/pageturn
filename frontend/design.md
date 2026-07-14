# PageTurn — Frontend Design

## Theme: Warm Bookstore

A cozy, inviting aesthetic inspired by independent bookshops — warm wood tones, cream paper, and gold accents.

---

## Color Palette

| Role | Hex | Usage |
|---|---|---|
| Primary brown | `#5C3A21` | Header background, primary buttons |
| Dark brown | `#3D2413` | Header hover, active states |
| Secondary leather | `#8B5E3C` | Secondary buttons, accents |
| Caramel accent | `#C8956C` | Links, highlights, hover states |
| Background | `#FFF8F0` | Page background (cream paper) |
| Card | `#FFFFFF` | Content cards, form backgrounds |
| Text (espresso) | `#2D1810` | Body text, headings |
| Muted (tan) | `#8B7355` | Secondary text, metadata |
| Success green | `#4A7C59` | "In Stock" badges |
| Danger red | `#B8323C` | "Out of Stock", error messages |
| Border beige | `#E8D5C4` | Card borders, dividers |
| Gold accent | `#D4A853` | Header highlights, star ratings |

## Typography

- **Headings:** `'Playfair Display', Georgia, serif` — elegant, classic book feel
- **Body:** `'Inter', -apple-system, BlinkMacSystemFont, sans-serif` — clean readability
- **Base size:** 16px
- **Scale:** 1.25 ratio (h6=16, h5=20, h4=25, h3=31, h2=39, h1=49)

## Layout

```
┌─────────────────────────────────────┐
│  HEADER  (5C3A21)                   │
│  [Logo]  [Browse] [Orders] [Profile]│
├─────────────────────────────────────┤
│                                     │
│  MAIN CONTENT  (max-width: 1200px)  │
│  centered, 24px padding             │
│                                     │
├─────────────────────────────────────┤
│  FOOTER  (3D2413)                   │
│  © PageTurn Bookstore               │
└─────────────────────────────────────┘
```

### Key Layout Rules
- Max-width: 1200px, centered with auto margins
- Content padding: 24px (16px on mobile)
- Sticky header at top
- Product grid: 3 columns desktop, 2 tablet, 1 mobile
- Cards have subtle shadow: `0 2px 8px rgba(92,58,33,0.1)`

## Pages

### Login (`#login`)
- Centered card form (max-width: 420px)
- Email + password inputs with icons
- "Sign In" button (primary brown)
- Link: "Don't have an account? Register"

### Register (`#register`)
- Centered card form (max-width: 420px)
- Name + email + password inputs
- "Create Account" button
- Link: "Already have an account? Sign In"

### Book Grid (`#products`)
- 3-column grid of book cards
- Each card: cover placeholder (coral gradient), title, author, price, stock badge
- Click card → navigate to book detail

### Book Detail (`#product/:id`)
- Two-column layout: cover placeholder left, info right
- Title, author, price, stock status
- Quantity selector + "Add to Cart" button
- Back to browse link

### My Orders (`#orders`)
- Table/list of orders: ID, date, total, status badge
- Click row → order detail
- Empty state: "No orders yet. Start browsing!"

### Order Detail (`#order/:id`)
- Order info card: ID, date, status
- Line items: product, quantity, price, total

### Profile (`#profile`)
- Card with editable fields: full name, address, phone
- "Save Changes" button
- "Delete Profile" link (danger)

## Navigation States

| State | Links |
|---|---|
| **Logged out** | [Browse Books] [Login] [Register] |
| **Logged in** | [Browse Books] [My Orders] [Profile] [+ Logout] |

Token stored in `localStorage`. On logout, clear token and redirect to Login.

## Responsive Breakpoints

| Device | Width | Columns |
|---|---|---|
| Desktop | ≥ 1024px | 3 |
| Tablet | 768px – 1023px | 2 |
| Mobile | < 768px | 1 |

Header collapses to hamburger menu on mobile.
