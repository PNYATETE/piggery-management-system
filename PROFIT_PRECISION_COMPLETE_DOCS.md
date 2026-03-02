# Profit Precision Upgrade - Complete Implementation Guide

## Overview
The Profit Precision Upgrade is a comprehensive profit analysis system for the Piggery Management System. It enables farm managers to track profitability at the sow level, by breeding cycle (parity), and across the entire farm operation.

## System Components

### 1. Database Layer

#### Core Tables
- **sow_parities** - Tracks breeding cycles with piglet metrics
- **sow_breeding_costs** - AI semen, boar service, pregnancy testing, farrowing assistance
- **sow_health_costs** - Veterinary services and medications
- **sow_feed_costs** - Feed allocation and costs per sow
- **labor_costs** - Farm labor expenses with flexible allocation methods
- **sow_misc_costs** - Miscellaneous operational costs
- **offspring_sales** - Piglet sale revenue
- **sow_culling_sales** - End-of-life sow sales value

#### Calculated Views
- **sow_profit_summary** - Lifetime profitability per sow (auto-calculated)
- **sow_parity_profit** - Per-breeding-cycle profitability
- **sow_lifetime_piglet_stats** - Production metrics over time

### 2. Frontend Components

#### Main Pages
- **Profit Analysis Dashboard** (`/dashboard/profit-analysis`)
  - Per-sow profitability tracking
  - Searchable sow list with sorting
  - Parity-level profit breakdown
  - Farm-wide metrics and summaries

#### Reusable Components
- **LaborCostForm** - Record labor expenses (hours-based or fixed)
- **HealthCostForm** - Track veterinary and medication costs
- **BreedingCostForm** - Record breeding-related expenses
- **SowProfitabilityRankingWidget** - Top 10 ranked sows by ROI
- **ProfitAlertsSystem** - Automated alerts based on thresholds
- **FinancialReportGenerator** - CSV export and report preview

### 3. API Endpoints

```
POST /api/labor-costs
GET  /api/labor-costs/summary

POST /api/health-costs
GET  /api/health-costs

POST /api/breeding-costs
GET  /api/breeding-costs

POST /api/parities
GET  /api/parities?sow_id={id}

GET  /api/profit/summary
GET  /api/profit/details?sow_id={id}
```

### 4. Utility Functions

#### Cost Calculations (`/lib/utils/labor-costs.ts`)
- `calculateLaborCost()` - Compute hourly or fixed costs
- `allocateLaborCosts()` - Distribute costs across sows
- `getTotalLaborCosts()` - Aggregate labor expenses

#### Report Generation (`/lib/utils/profit-reports.ts`)
- `generateSowProfitReport()` - Create CSV export
- `downloadReport()` - Client-side file download

## Feature Walkthrough

### Recording Costs

1. **Labor Costs**
   - Navigate to Labor Cost Form
   - Select date and labor category (feeding, cleaning, farrowing, piglet care)
   - Choose payment method (hourly rate or fixed cost)
   - Select allocation method (per sow, per parity, or farm-wide)
   - Submit to save and auto-allocate to profit calculations

2. **Health Costs**
   - Select medication/service type
   - Specify quantity and unit cost
   - Choose allocation type (sow, parity, piglet group, or farm-wide)
   - Add notes for record-keeping

3. **Breeding Costs**
   - Select cost type (AI semen, boar service, pregnancy test, farrowing assistance)
   - Specify sow and parity number
   - Enter quantity and unit cost
   - Track breeding expenses linked to specific parities

### Viewing Profitability

1. **Dashboard**
   - View farm-wide profit metrics
   - Search and filter sows by status
   - Sort by ROI, profit amount, or number of parities
   - Click any sow to see detailed cost/revenue breakdown
   - Review parity-level profit trends

2. **Ranking Widget**
   - See top 10 performers by ROI
   - Identify trending sows (up/down/stable indicators)
   - Quick access to key metrics per sow

3. **Alerts System**
   - Critical alerts for ROI < -50%
   - Warnings for underperforming sows
   - Positive alerts for excellent performers (ROI > 100%)
   - Customizable thresholds for all alert types

4. **Financial Reports**
   - Generate filtered reports (all sows, top/bottom performers, by ROI)
   - Export as CSV for spreadsheet analysis
   - View detailed preview before export
   - Track totals and averages

## Integration Points

### With Existing Systems
- **Feed Inventory**: Automatically integrated via `sow_feed_costs` table
- **Health Records**: Links to existing veterinary data
- **Breeding Management**: Connects to parity tracking system
- **Sales Module**: Pulls offspring and culling sales data

### Data Flow
```
Feed Inventory ─┐
Health Records ─┤
Breeding Data ──┼─→ Cost Tables ──→ Profit Views ──→ Dashboard
Labor Tracking ─┤
Sales Data ─────┘
```

## Profit Calculation Formula

$$\text{Sow Profit} = \text{Total Revenue} - \text{Total Costs}$$

$$\text{Total Revenue} = \text{Piglet Sales} + \text{Culling Sales}$$

$$\text{Total Costs} = \text{Labor} + \text{Feed} + \text{Health} + \text{Breeding} + \text{Misc}$$

$$\text{ROI\%} = \frac{\text{Lifetime Profit}}{\text{Total Costs}} \times 100$$

## Configuration & Customization

### Alert Thresholds
Edit thresholds in `ProfitAlertsSystem` component:
```typescript
const DEFAULT_THRESHOLDS: ThresholdConfig = {
  minROI: 0,              // Minimum acceptable ROI
  maxMortalityRate: 25,   // Maximum mortality %
  minPigletsWeaned: 8,    // Minimum weaned per parity
  maxCostPerPiglet: 50,   // Max cost per piglet
};
```

### Cost Categories
- **Labor**: feeding, cleaning, farrowing, piglet_care, other
- **Health**: medication, vaccination, treatment, testing
- **Breeding**: ai_semen, boar_service, pregnancy_test, farrowing_help, other

### Allocation Methods
- **Per Sow**: Cost distributed to individual sow's lifetime profit
- **Per Parity**: Cost allocated to specific breeding cycle
- **Per Piglet Group**: Cost spread across litter members
- **Farm-Wide**: Cost divided equally across all active sows

## Usage Examples

### Recording a Complete Parity Cycle

1. **Farrowing Record**
   ```
   Sow: SOW-001
   Parity: 5
   Farrowing Date: 2024-02-15
   Piglets Born Alive: 12
   Stillbirths: 1
   Pre-Weaning Deaths: 2
   Weaned: 9
   ```

2. **Associated Costs**
   - Breeding cost: $45 (AI semen) - recorded at breeding
   - Health costs: $120 (pregnancy check, farrowing assistance)
   - Labor: 8 hours @ $20/hr = $160 (farrowing labor)
   - Feed: $85 (pre-weaning supplements)
   - **Total Parity Cost**: $410

3. **Revenue**
   - 9 piglets @ $80 each = $720
   - **Parity Profit**: $310

4. **Lifetime (Sow-001 across 5 parities)**
   - Total Revenue: $3,500
   - Total Costs: $1,800
   - **Lifetime Profit**: $1,700
   - **ROI**: 94.4%

### Exporting a Financial Report

1. Navigate to Profit Analysis → Financial Reports
2. Select report type (e.g., "Top Performers")
3. Click "Export CSV"
4. File downloads with structured data ready for accounting software

## Troubleshooting

### No Profit Data Showing
- Verify sow_parities records exist
- Check that costs have been recorded
- Ensure revenue entries (offspring_sales, culling_sales) are present

### Incorrect ROI Calculations
- Verify all costs for the sow are recorded
- Check that allocation method is correct
- Ensure piglet counts are accurate in parity records

### Missing Costs
- Confirm API endpoint is working (`GET /api/labor-costs`, etc.)
- Check that user has permission to view farm costs
- Verify cost date is within expected range

## Performance Optimization

- Profit views are indexed on `farm_id`, `sow_id`, `parity_number`
- Dashboard caches summary data (5-minute refresh)
- Bulk operations supported for labor/feed cost imports
- Lazy-load detailed reports for large datasets

## Security

- All queries filtered by `farm_id` from user profile
- Row-level security policies prevent cross-farm access
- Cost modifications logged with `created_by` audit trail
- Export restricted to farm owners/managers

## Future Enhancements

- Predictive cost modeling using historical trends
- Automated culling recommendations based on ROI thresholds
- Multi-period comparisons (month-over-month, year-over-year)
- Cost benchmarking against industry standards
- Integration with external accounting software
- Piglet-level profitability tracking
- Feed efficiency metrics per sow
- Genetic line profitability analysis

## Support & Documentation

- **API Documentation**: See `/PROFIT_PRECISION_GUIDE.md` for detailed API specs
- **Component Library**: Import cost forms from `/components/costs/`
- **Utility Functions**: Reusable helpers in `/lib/utils/labor-costs.ts`
- **Database Queries**: View calculations in Supabase dashboard

---

**Last Updated**: 2026-02-08
**Version**: 1.0.0
**Status**: Production Ready
