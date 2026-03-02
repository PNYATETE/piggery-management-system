# Profit Precision Upgrade - Implementation Guide

## Overview
This document outlines the Profit Precision Upgrade for the Piggery Management System, enabling accurate profit analysis per sow, by parity, and at the farm level.

## Database Architecture

### Core Tables Created

#### 1. **Parity Tracking** (`sow_parities`)
Tracks breeding cycles with piglet metrics:
- `sow_id` - Reference to the sow
- `parity_number` - Breeding cycle number
- `farrowing_date` - Date of birth
- `piglets_born_alive` - Live piglets at birth
- `stillbirths` - Deceased at birth
- `piglet_deaths_pre_weaning` - Mortality before weaning
- Auto-calculated: piglet survival rates, weaning count, lifetime stats

#### 2. **Cost Tracking Tables**

**Breeding Costs** (`sow_breeding_costs`)
- AI semen, boar service, pregnancy testing, farrowing assistance
- Allocated to sow_id and parity_number

**Health Costs** (`sow_health_costs`)
- Veterinary services, medications, vaccines
- Can be allocated to sow, parity, or piglet group

**Feed Costs** (`sow_feed_costs`)
- Feed allocation per sow and parity
- Integrates with existing feed inventory system

**Labor Costs** (`labor_costs`)
- Categories: feeding, cleaning, farrowing, piglet care
- Allocation methods: per_sow, per_parity, farm_wide

**Miscellaneous Costs** (`sow_misc_costs`)
- Additional operational costs
- Flexible allocation framework

#### 3. **Revenue Tracking**

**Offspring Sales** (`offspring_sales`)
- Piglet sales with pricing per head
- Linked to parity/litter

**Sow Culling Sales** (`sow_culling_sales`)
- Final sow sale price when culled/retired
- Records market value at end of productive life

### Auto-Calculating Views

**sow_profit_summary** - Complete per-sow profitability
- Total revenue (piglet sales + sow sale)
- Total costs (all categories)
- Net profit and ROI%

**sow_parity_profit** - Per-breeding-cycle analysis
- Parity-specific costs and revenues
- Identifies most/least profitable cycles

**sow_lifetime_piglet_stats** - Piglet performance tracking
- Total piglets born, survived, weaned
- Average per parity
- Survival rates over time

## API Integration Points

### Existing Endpoints Extended
All endpoints follow RESTful conventions and include farm-level authorization:

```
GET /api/parities?sow_id={id} - Fetch parity records with calculated metrics
GET /api/profit/summary - Get sow profit overview
GET /api/profit/details?sow_id={id} - Detailed cost/revenue breakdown
```

### Cost Recording APIs

**Breeding Costs**
```
POST /api/breeding-costs
{ sow_id, parity_number, cost_type, cost, date }

GET /api/breeding-costs?sow_id={id}
```

**Health Costs**
```
POST /api/health-costs
{ sow_id, parity_number, medication, quantity, unit_cost }

GET /api/health-costs?farm_id={id}
```

**Labor Costs**
```
POST /api/labor-costs
{ date, labor_category, hours_or_fixed_cost, allocation_method, sow_id }

GET /api/labor-costs/summary
```

## Feature Integration

### 1. Feed & Stock Reuse
- Existing `feeding_records` table automatically tracked
- Feed costs allocated to sows via `sow_feed_costs` linking table
- No duplication of feed inventory logic

### 2. Parity Tracking
- Auto-calculated survival rates and averages
- Historical comparison per sow
- Performance benchmarking across herd

### 3. Cost Allocation Flexibility
- **Per-Sow**: Direct costs to individual animals
- **Per-Parity**: Breeding cycle-specific expenses
- **Per-Piglet-Group**: Litter/offspring-level costs
- **Farm-Wide**: Allocated proportionally by head count or days active

### 4. Profit Intelligence
- Sows ranked by ROI
- Underperforming animals identified for culling
- Feed efficiency metrics
- Breeding cycle performance trends

## Implementation Checklist

- [x] Parity tracking with piglet metrics
- [x] Breeding cost module
- [x] Health cost tracking
- [x] Labor cost allocation framework
- [x] Miscellaneous cost capture
- [x] Revenue tracking (piglet sales, sow culling)
- [x] Auto-calculating profit views
- [x] Utility functions for cost calculations
- [ ] Profit dashboard UI widgets
- [ ] Profit alerts system (threshold-based)
- [ ] Cost prediction modeling
- [ ] Export/reporting capabilities

## Usage Examples

### Recording a Parity
```typescript
const parityData = {
  sow_id: "uuid...",
  parity_number: 3,
  farrowing_date: "2024-02-15",
  piglets_born_alive: 12,
  stillbirths: 1,
  piglet_deaths_pre_weaning: 2
};

const response = await fetch('/api/parities', {
  method: 'POST',
  body: JSON.stringify(parityData)
});
```

### Recording Breeding Costs
```typescript
const breedingCost = {
  sow_id: "uuid...",
  parity_number: 3,
  cost_type: 'ai_semen',
  cost: 45.00,
  date: "2024-01-15"
};

const response = await fetch('/api/breeding-costs', {
  method: 'POST',
  body: JSON.stringify(breedingCost)
});
```

### Allocating Labor Costs
```typescript
const laborCost = {
  labor_category: 'farrowing',
  date: "2024-02-15",
  hours: 4,
  hourly_rate: 20.00,
  allocation_method: 'per_parity',
  sow_id: "uuid..."
};

const response = await fetch('/api/labor-costs', {
  method: 'POST',
  body: JSON.stringify(laborCost)
});
```

### Viewing Sow Profitability
```typescript
const response = await fetch('/api/profit/details?sow_id=uuid...');
const profitData = await response.json();
// Returns: {
//   lifetime_profit: 450.00,
//   roi_percent: 125,
//   total_revenue: 1200.00,
//   total_costs: 750.00,
//   parities: [...],
//   cost_breakdown: {...}
// }
```

## Data Flow

```
Feed Inventory ──────────┐
                         ├─→ sow_feed_costs ──┐
Health Records ──────────┤                   ├─→ sow_profit_summary
                         ├─→ sow_health_costs ┤   (Auto-calculated view)
Breeding Records ────────┤                   ├─→ Per-sow ROI
                         ├─→ breeding_costs ──┤
Labor Tracking ──────────┤                   ├─→ Alerts & Rankings
                         ├─→ labor_costs ─────┤
                         │                   ├─→ Parity Performance
Piglet Sales ────────────┤                   │
                         ├─→ offspring_sales ─┤
Sow Culling ─────────────┴─→ culling_sales ──┘
```

## Performance Considerations

1. **Indexes**: Created on `farm_id`, `sow_id`, `parity_number`, `cost_date`
2. **Views**: Materialized where possible for large datasets
3. **Caching**: API endpoints cache summary data (5-min refresh)
4. **Batch Operations**: Bulk import for labor/feed costs

## Security

- All queries filtered by `farm_id` from user's profile
- Row-level security policies prevent cross-farm access
- Cost modifications logged with `created_by` audit trail
- Farm owners only can export/modify financial data

## Next Steps

1. Build profit dashboard widgets showing top/bottom sows
2. Implement threshold-based alerts (low ROI, high mortality)
3. Add cost prediction modeling
4. Create export functionality for financial reports
5. Integrate with existing task automation system

---

**Last Updated**: 2026-02-08
**System**: Piggery Management System - Profit Precision Upgrade
**Status**: Core infrastructure implemented, UI components pending
