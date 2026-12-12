# PropPilot Enterprise — Database Schema & Data Models

## 1. Overview & Cloud Firestore Structure

PropPilot structures its enterprise data models across top-level collections in Cloud Firestore (Database ID: `ai-studio-proppilotaiprope-e142c207-86aa-4ce0-8232-174b42791aa8`), with strict organization filtering applied on every query.

Every record conforms to a canonical TypeScript interface defined in `/src/types/index.ts`.

---

## 2. Core Collections & Entity Schemas

### 2.1 `organizations`
Represents customer operating companies (e.g. Apex Facilities & Real Estate LLC, Abu Dhabi Marina Capital Holdings).

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`org-...`) |
| `name` | `string` | Yes | Legal business name in UAE |
| `logo` | `string` | No | Brand asset URL |
| `businessEmail` | `string` | Yes | Primary billing/contact email |
| `phone` | `string` | No | Operational telephone |
| `country` | `string` | Yes | Country of registration (`United Arab Emirates`) |
| `city` | `string` | Yes | Emirate (`Dubai`, `Abu Dhabi`, `Sharjah`) |
| `defaultCurrency` | `string` | Yes | `AED` |
| `vatRate` | `number` | Yes | Fixed FTA VAT rate (`5.00`) |
| `subscriptionPlan` | `string` | Yes | `Professional` or `Enterprise` |
| `status` | `string` | Yes | `active` or `suspended` |
| `createdAt` | `string` | Yes | ISO 8601 timestamp |

### 2.2 `properties`
Represents physical developments, towers, or communities under management.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`prop-...`) |
| `organizationId` | `string` | Yes | Scoped organization foreign key |
| `name` | `string` | Yes | Property title (e.g., Burj Crown Residence) |
| `type` | `string` | Yes | `Residential`, `Commercial`, `Mixed-use`, `Industrial` |
| `address` | `string` | Yes | Street address in UAE |
| `buildingName` | `string` | Yes | Building title |
| `area` | `string` | Yes | Community (e.g., Downtown Dubai, Business Bay) |
| `city` | `string` | Yes | City (Dubai, Abu Dhabi) |
| `country` | `string` | Yes | `United Arab Emirates` |
| `floors` | `number` | Yes | Total physical floors |
| `totalUnits` | `number` | Yes | Total inventory count |
| `occupiedUnits` | `number` | Yes | Active leased units count |
| `status` | `string` | Yes | `Active`, `Under Construction`, `Inactive` |
| `amenities` | `string[]` | Yes | Facilities (Gym, Pool, Security) |

### 2.3 `units`
Represents individual rentable suites, offices, apartments, or retail bays.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`unit-...`) |
| `organizationId` | `string` | Yes | Scoped organization foreign key |
| `propertyId` | `string` | Yes | Parent property foreign key |
| `unitNumber` | `string` | Yes | Suite identifier (e.g., Suite 101, Apt 4201) |
| `floor` | `number` | Yes | Floor number |
| `unitType` | `string` | Yes | Unit category (`1BHK`, `2BHK`, `Penthouse`, `Office Suite`) |
| `areaSqFt` | `number` | Yes | Gross leasable area in square feet |
| `monthlyRent` | `number` | Yes | Base monthly rent in AED |
| `annualRent` | `number` | Yes | Base yearly rent in AED |
| `occupancyStatus` | `string` | Yes | `Vacant`, `Occupied`, `Reserved`, `Under Maintenance` |
| `tenantId` | `string` | No | Current occupant foreign key |
| `tenantName` | `string` | No | Current occupant full name |
| `currentLeaseId` | `string` | No | Active lease agreement foreign key |

### 2.4 `tenants`
Represents individuals or corporate leaseholders.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`tenant-...`) |
| `organizationId` | `string` | Yes | Scoped organization foreign key |
| `fullName` | `string` | Yes | Legal leaseholder name |
| `email` | `string` | Yes | Contact email address |
| `phone` | `string` | Yes | UAE mobile number (+971...) |
| `assignedPropertyId` | `string` | Yes | Property reference |
| `assignedUnitId` | `string` | Yes | Unit reference |
| `leaseStartDate` | `string` | Yes | Contract start date (YYYY-MM-DD) |
| `leaseEndDate` | `string` | Yes | Contract expiry date (YYYY-MM-DD) |
| `monthlyRent` | `number` | Yes | Contracted rent in AED |
| `securityDeposit` | `number` | Yes | Deposit held in AED |
| `status` | `string` | Yes | `Active`, `Notice`, `Past`, `Suspended` |

### 2.5 `leases`
Authoritative rental contracts registered under UAE / RERA Ejari standards.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`lease-...`) |
| `leaseNumber` | `string` | Yes | Official lease reference (e.g. `LS-2026-001`) |
| `organizationId` | `string` | Yes | Scoped organization foreign key |
| `propertyId` | `string` | Yes | Property reference |
| `unitId` | `string` | Yes | Unit reference |
| `tenantId` | `string` | Yes | Tenant reference |
| `startDate` | `string` | Yes | Effective lease commencement |
| `endDate` | `string` | Yes | Effective lease expiration |
| `annualRent` | `number` | Yes | Total annual contract sum |
| `monthlyRent` | `number` | Yes | Amortized monthly sum |
| `securityDeposit` | `number` | Yes | Refundable security deposit |
| `paymentFrequency` | `string` | Yes | `Annual`, `Bi-annual`, `Quarterly`, `Monthly` |
| `chequesCount` | `number` | Yes | Number of post-dated rental cheques |
| `ejariNumber` | `string` | Yes | Dubai Land Department Ejari ID |
| `status` | `string` | Yes | `Active`, `Expiring`, `Expired`, `Terminated`, `Renewed` |

### 2.6 `invoices`
Fiscal documents compliant with UAE FTA VAT Law.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`inv-...`) |
| `invoiceNumber` | `string` | Yes | Unique sequence (`INV-2026-001`) |
| `organizationId` | `string` | Yes | Scoped organization foreign key |
| `customerName` | `string` | Yes | Billed resident or company |
| `customerEmail` | `string` | Yes | Billed email address |
| `lineItems` | `array` | Yes | Items breakdown (`description`, `quantity`, `unitPrice`, `total`) |
| `subtotal` | `number` | Yes | Net pre-tax sum in AED |
| `taxRate` | `number` | Yes | 5.00% standard VAT rate |
| `taxAmount` | `number` | Yes | Calculated VAT sum in AED |
| `totalAmount` | `number` | Yes | Gross payable sum in AED |
| `paidAmount` | `number` | Yes | Total amount received to date |
| `balanceDue` | `number` | Yes | Outstanding balance in AED |
| `paymentStatus` | `string` | Yes | `Pending`, `Partially Paid`, `Paid`, `Overdue`, `Cancelled` |
| `paidDate` | `string` | No | Timestamp of full settlement |
| `dueDate` | `string` | Yes | Payment deadline (YYYY-MM-DD) |

### 2.7 `audit_logs`
Immutable compliance and forensic log for audit trail.

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Primary key (`audit-...`) |
| `organizationId` | `string` | Yes | Scoped organization foreign key |
| `userId` | `string` | Yes | Acting user UID |
| `userName` | `string` | Yes | Acting user full name |
| `action` | `string` | Yes | Normalized action code (`LEASE_CREATED`, `INVOICE_PAID`, etc.) |
| `resourceType` | `string` | Yes | Target entity type (`Lease`, `Unit`, `Invoice`) |
| `resourceId` | `string` | Yes | Target entity identifier |
| `details` | `string` | Yes | Human-readable explanation of mutation |
| `timestamp` | `string` | Yes | ISO 8601 UTC timestamp |

---

## 3. Storage Object Path Hierarchy

Cloud Storage objects are organized strictly by organization:
```
organizations/{organizationId}/leases/{leaseId}_{filename}
organizations/{organizationId}/kyc/{tenantId}_{documentType}_{filename}
organizations/{organizationId}/invoices/{invoiceId}.pdf
organizations/{organizationId}/workorders/{ticketId}_{photoId}.jpg
```
Access to storage objects is protected by `storage.rules`, enforcing that the user's authenticated organization ID matches the storage path prefix.
