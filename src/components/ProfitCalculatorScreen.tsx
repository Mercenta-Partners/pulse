import Badge from '@cloudscape-design/components/badge';
import BarChart from '@cloudscape-design/components/bar-chart';
import Box from '@cloudscape-design/components/box';
import Checkbox from '@cloudscape-design/components/checkbox';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import FormField from '@cloudscape-design/components/form-field';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Tabs from '@cloudscape-design/components/tabs';
import { useEffect, useMemo, useState } from 'react';
import {
  formatCompactCurrency,
  formatCurrency,
  getCurrencySymbol,
  getMarketplaceMeta,
  getProductByAsin,
  getProducts,
  getSupplierEstimate,
  type AppMode,
  type Marketplace,
} from '../services/apiService.ts';

interface ProfitCalculatorScreenProps {
  marketplace: Marketplace;
  appMode: AppMode;
  selectedAsin: string;
  onSelectAsin: (asin: string) => void;
}

function parseNum(value: string, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export default function ProfitCalculatorScreen({
  marketplace,
  appMode,
  selectedAsin,
  onSelectAsin,
}: ProfitCalculatorScreenProps) {
  const products = useMemo(() => getProducts(marketplace), [marketplace]);
  const product = useMemo(
    () => getProductByAsin(selectedAsin, marketplace),
    [selectedAsin, marketplace]
  );

  const [activeTabId, setActiveTabId] = useState<string>(appMode === 'FBA' ? 'fba' : 'vendor1p');

  // FBA inputs
  const [fbaPrice, setFbaPrice] = useState(String(product.price));
  const [referralPct, setReferralPct] = useState(String(product.referralFeePct));
  const [fbaFee, setFbaFee] = useState(String(product.fbaFee));
  const [storageFee, setStorageFee] = useState(String(product.monthlyStorageFee));
  const [landedCost, setLandedCost] = useState(String(product.estimatedLandedCost));
  const [adBufferPct, setAdBufferPct] = useState('10');

  // Vendor 1P Wholesale inputs
  const [rrp, setRrp] = useState(String(product.price));
  const mpMeta = getMarketplaceMeta(marketplace);
  const [vatPct, setVatPct] = useState(String(mpMeta.defaultTaxPct));
  const [wholesaleCost, setWholesaleCost] = useState(String(product.wholesaleCost));
  const [coopPct, setCoopPct] = useState(String(product.coopAllowancePct));
  const [damagePct, setDamagePct] = useState(String(product.damageAllowancePct));
  const [poUnits, setPoUnits] = useState(String(product.monthlySales));

  // Sourcing checklist state
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveTabId(appMode === 'FBA' ? 'fba' : 'vendor1p');
  }, [appMode]);

  useEffect(() => {
    setFbaPrice(String(product.price));
    setReferralPct(String(product.referralFeePct));
    setFbaFee(String(product.fbaFee));
    setStorageFee(String(product.monthlyStorageFee));
    setLandedCost(String(product.estimatedLandedCost));

    setRrp(String(product.price));
    setVatPct(String(mpMeta.defaultTaxPct));
    setWholesaleCost(String(product.wholesaleCost));
    setCoopPct(String(product.coopAllowancePct));
    setDamagePct(String(product.damageAllowancePct));
    setPoUnits(String(product.monthlySales));
  }, [product, marketplace]);

  const symbol = getCurrencySymbol(marketplace);

  // FBA calculations
  const fbaCalc = useMemo(() => {
    const price = parseNum(fbaPrice);
    const refFee = price * (parseNum(referralPct) / 100);
    const fulfill = parseNum(fbaFee);
    const storage = parseNum(storageFee);
    const cost = parseNum(landedCost);
    const ppc = price * (parseNum(adBufferPct) / 100);
    const totalCosts = refFee + fulfill + storage + cost + ppc;
    const netProfit = price - totalCosts;
    const netMarginPct = price > 0 ? (netProfit / price) * 100 : 0;
    const roiPct = cost > 0 ? (netProfit / cost) * 100 : 0;
    return { price, refFee, fulfill, storage, cost, ppc, netProfit, netMarginPct, roiPct };
  }, [fbaPrice, referralPct, fbaFee, storageFee, landedCost, adBufferPct]);

  // Vendor 1P Wholesale calculations
  const vendorCalc = useMemo(() => {
    const retailGross = parseNum(rrp);
    const taxRate = parseNum(vatPct) / 100;
    const netRetailExTax = retailGross / (1 + taxRate);
    const vatAmount = retailGross - netRetailExTax;
    const cost = parseNum(wholesaleCost);
    const coop = cost * (parseNum(coopPct) / 100);
    const damage = cost * (parseNum(damagePct) / 100);
    const netRealisedWholesale = cost - coop - damage;
    const landed = parseNum(landedCost);
    const distributorProfit = netRealisedWholesale - landed;
    const distributorMarginPct =
      netRealisedWholesale > 0 ? (distributorProfit / netRealisedWholesale) * 100 : 0;
    const amazonRetailMarginPct =
      netRetailExTax > 0 ? ((netRetailExTax - netRealisedWholesale) / netRetailExTax) * 100 : 0;
    const monthlyUnits = parseNum(poUnits);
    const monthlyPoValue = netRealisedWholesale * monthlyUnits;

    return {
      retailGross,
      vatAmount,
      netRetailExTax,
      cost,
      coop,
      damage,
      netRealisedWholesale,
      distributorProfit,
      distributorMarginPct,
      amazonRetailMarginPct,
      monthlyUnits,
      monthlyPoValue,
    };
  }, [rrp, vatPct, wholesaleCost, coopPct, damagePct, poUnits, landedCost]);

  const supplier = useMemo(
    () => getSupplierEstimate(product.category, marketplace),
    [product.category, marketplace]
  );

  const completedChecklistCount = supplier.checklist.filter((c) => checkedItems[c.id]).length;
  const checklistPct = Math.round((completedChecklistCount / supplier.checklist.length) * 100);

  const productOptions: SelectProps.Option[] = useMemo(
    () =>
      products.map((p) => ({
        label: `${p.asin} — ${p.title.slice(0, 62)}${p.title.length > 62 ? '...' : ''}`,
        value: p.asin,
        description: `${p.brand} · ${formatCurrency(p.price, marketplace)} · ${p.sellerType}`,
      })),
    [products, marketplace]
  );

  const selectedOption =
    productOptions.find((opt) => opt.value === product.asin) ?? productOptions[0];

  return (
    <SpaceBetween size="l">
      <Header
        variant="h1"
        description="Model FBA Seller unit economics, Vendor Central 1P wholesale margins, and factory sourcing estimates side by side."
      >
        Dual Profit, Fee &amp; Sourcing Calculator
      </Header>

      <Container header={<Header variant="h2">Load Product Baseline</Header>}>
        <FormField label="Select product from marketplace catalog" stretch>
          <Select
            selectedOption={selectedOption}
            onChange={({ detail }) => {
              if (detail.selectedOption.value) {
                onSelectAsin(detail.selectedOption.value);
              }
            }}
            options={productOptions}
            filteringType="auto"
          />
        </FormField>
      </Container>

      <Tabs
        activeTabId={activeTabId}
        onChange={({ detail }) => setActiveTabId(detail.activeTabId)}
        tabs={[
          {
            id: 'fba',
            label: 'FBA Seller View',
            content: (
              <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 7 } }]}>
                <Container header={<Header variant="h2">FBA Cost Inputs ({symbol})</Header>}>
                  <SpaceBetween size="m">
                    <ColumnLayout columns={2}>
                      <FormField label={`Selling Price (${symbol})`}>
                        <Input
                          type="number"
                          value={fbaPrice}
                          onChange={({ detail }) => setFbaPrice(detail.value)}
                        />
                      </FormField>
                      <FormField label="Referral Fee (%)">
                        <Input
                          type="number"
                          value={referralPct}
                          onChange={({ detail }) => setReferralPct(detail.value)}
                        />
                      </FormField>
                      <FormField label={`FBA Fulfillment Fee (${symbol})`}>
                        <Input
                          type="number"
                          value={fbaFee}
                          onChange={({ detail }) => setFbaFee(detail.value)}
                        />
                      </FormField>
                      <FormField label={`Monthly Storage Fee (${symbol})`}>
                        <Input
                          type="number"
                          value={storageFee}
                          onChange={({ detail }) => setStorageFee(detail.value)}
                        />
                      </FormField>
                      <FormField label={`Est. Landed / Mfg Cost (${symbol})`}>
                        <Input
                          type="number"
                          value={landedCost}
                          onChange={({ detail }) => setLandedCost(detail.value)}
                        />
                      </FormField>
                      <FormField label="PPC Ad Spend Buffer (%)">
                        <Input
                          type="number"
                          value={adBufferPct}
                          onChange={({ detail }) => setAdBufferPct(detail.value)}
                        />
                      </FormField>
                    </ColumnLayout>
                  </SpaceBetween>
                </Container>

                <SpaceBetween size="l">
                  <ColumnLayout columns={3}>
                    <Container header={<Header variant="h3">Net Profit / Unit</Header>}>
                      <Box fontSize="display-l" fontWeight="bold">
                        {formatCurrency(fbaCalc.netProfit, marketplace)}
                      </Box>
                      <StatusIndicator type={fbaCalc.netProfit > 0 ? 'success' : 'error'}>
                        {fbaCalc.netProfit > 0 ? 'Profitable SKU' : 'Loss Making'}
                      </StatusIndicator>
                    </Container>

                    <Container header={<Header variant="h3">Net Margin %</Header>}>
                      <Box fontSize="display-l" fontWeight="bold">
                        {fbaCalc.netMarginPct.toFixed(1)}%
                      </Box>
                      <Box variant="small" color="text-body-secondary">
                        Target benchmark: &ge; 20%
                      </Box>
                    </Container>

                    <Container header={<Header variant="h3">ROI %</Header>}>
                      <Box fontSize="display-l" fontWeight="bold">
                        {fbaCalc.roiPct.toFixed(0)}%
                      </Box>
                      <Box variant="small" color="text-body-secondary">
                        On landed unit cost
                      </Box>
                    </Container>
                  </ColumnLayout>

                  <Container header={<Header variant="h2">Per-Unit Economics Breakdown</Header>}>
                    <BarChart
                      height={260}
                      hideFilter
                      xTitle="Cost Component"
                      yTitle={`Amount (${symbol})`}
                      series={[
                        {
                          title: `Per Unit (${symbol})`,
                          type: 'bar',
                          data: [
                            { x: 'Referral Fee', y: Number(fbaCalc.refFee.toFixed(2)) },
                            { x: 'FBA Fee', y: Number(fbaCalc.fulfill.toFixed(2)) },
                            { x: 'Storage', y: Number(fbaCalc.storage.toFixed(2)) },
                            { x: 'Landed Cost', y: Number(fbaCalc.cost.toFixed(2)) },
                            { x: 'PPC Buffer', y: Number(fbaCalc.ppc.toFixed(2)) },
                            { x: 'Net Profit', y: Number(fbaCalc.netProfit.toFixed(2)) },
                          ],
                        },
                      ]}
                    />
                  </Container>
                </SpaceBetween>
              </Grid>
            ),
          },
          {
            id: 'vendor1p',
            label: 'Vendor 1P Wholesale View',
            content: (
              <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 7 } }]}>
                <Container header={<Header variant="h2">1P Wholesale Terms ({symbol})</Header>}>
                  <ColumnLayout columns={2}>
                    <FormField label={`Retail Price / RRP (${symbol})`}>
                      <Input
                        type="number"
                        value={rrp}
                        onChange={({ detail }) => setRrp(detail.value)}
                      />
                    </FormField>
                    <FormField label={mpMeta.defaultTaxPct > 0 ? `${mpMeta.code} VAT / GST / Tax (%)` : 'Sales Tax Buffer (%)'}>
                      <Input
                        type="number"
                        value={vatPct}
                        onChange={({ detail }) => setVatPct(detail.value)}
                      />
                    </FormField>
                    <FormField label={`Wholesale Cost Price (${symbol})`}>
                      <Input
                        type="number"
                        value={wholesaleCost}
                        onChange={({ detail }) => setWholesaleCost(detail.value)}
                      />
                    </FormField>
                    <FormField label={`Supplier Landed Cost (${symbol})`}>
                      <Input
                        type="number"
                        value={landedCost}
                        onChange={({ detail }) => setLandedCost(detail.value)}
                      />
                    </FormField>
                    <FormField label="Trade / Co-op Allowance (%)">
                      <Input
                        type="number"
                        value={coopPct}
                        onChange={({ detail }) => setCoopPct(detail.value)}
                      />
                    </FormField>
                    <FormField label="Damage & Freight Allowance (%)">
                      <Input
                        type="number"
                        value={damagePct}
                        onChange={({ detail }) => setDamagePct(detail.value)}
                      />
                    </FormField>
                    <FormField label="Est. Monthly PO Volume (units)">
                      <Input
                        type="number"
                        value={poUnits}
                        onChange={({ detail }) => setPoUnits(detail.value)}
                      />
                    </FormField>
                  </ColumnLayout>
                </Container>

                <SpaceBetween size="l">
                  <ColumnLayout columns={3}>
                    <Container header={<Header variant="h3">Distributor Net Margin</Header>}>
                      <Box fontSize="display-l" fontWeight="bold">
                        {vendorCalc.distributorMarginPct.toFixed(1)}%
                      </Box>
                      <Box variant="small" color="text-body-secondary">
                        {formatCurrency(vendorCalc.distributorProfit, marketplace)} / unit net
                      </Box>
                    </Container>

                    <Container header={<Header variant="h3">Amazon Retail Margin</Header>}>
                      <Box fontSize="display-l" fontWeight="bold">
                        {vendorCalc.amazonRetailMarginPct.toFixed(1)}%
                      </Box>
                      <StatusIndicator
                        type={vendorCalc.amazonRetailMarginPct >= 28 ? 'success' : 'warning'}
                      >
                        {vendorCalc.amazonRetailMarginPct >= 28 ? 'Vendor Viable' : 'Tight for 1P'}
                      </StatusIndicator>
                    </Container>

                    <Container header={<Header variant="h3">Projected Monthly PO</Header>}>
                      <Box fontSize="display-l" fontWeight="bold">
                        {formatCompactCurrency(vendorCalc.monthlyPoValue, marketplace)}
                      </Box>
                      <Box variant="small" color="text-body-secondary">
                        {vendorCalc.monthlyUnits.toLocaleString()} units / mo net
                      </Box>
                    </Container>
                  </ColumnLayout>

                  <Container header={<Header variant="h2">1P Retail Waterfall Summary</Header>}>
                    <KeyValuePairs
                      columns={3}
                      items={[
                        { label: 'Retail Price (Inc. Tax)', value: formatCurrency(vendorCalc.retailGross, marketplace) },
                        { label: mpMeta.defaultTaxPct > 0 ? `${mpMeta.code} Tax Deducted` : 'Tax Deducted', value: formatCurrency(vendorCalc.vatAmount, marketplace) },
                        { label: 'Net Selling Price (Ex-Tax)', value: formatCurrency(vendorCalc.netRetailExTax, marketplace) },
                        { label: 'Gross Wholesale Price', value: formatCurrency(vendorCalc.cost, marketplace) },
                        { label: 'Co-op + Damage Deductions', value: `-${formatCurrency(vendorCalc.coop + vendorCalc.damage, marketplace)}` },
                        { label: 'Net Realised Wholesale', value: formatCurrency(vendorCalc.netRealisedWholesale, marketplace) },
                      ]}
                    />
                  </Container>
                </SpaceBetween>
              </Grid>
            ),
          },
          {
            id: 'sourcing',
            label: 'Supplier & Cost Estimator',
            content: (
              <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 7 } }]}>
                <Container header={<Header variant="h2">Category Sourcing Benchmarks</Header>}>
                  <SpaceBetween size="m">
                    <KeyValuePairs
                      columns={1}
                      items={[
                        { label: 'Product Category', value: supplier.category },
                        {
                          label: 'Estimated Factory Unit Cost Range',
                          value: `${formatCurrency(supplier.unitCostLow, marketplace)} (Low) · ${formatCurrency(
                            supplier.unitCostMid,
                            marketplace
                          )} (Mid) · ${formatCurrency(supplier.unitCostHigh, marketplace)} (High)`,
                        },
                        { label: 'Typical MOQ', value: `${supplier.typicalMoq.toLocaleString()} units` },
                        { label: 'Typical Lead Time', value: supplier.leadTimeDays },
                        { label: 'Recommended Freight Mode', value: supplier.freightMethod },
                        { label: 'Compliance & Testing Notes', value: supplier.certificationNotes },
                      ]}
                    />
                  </SpaceBetween>
                </Container>

                <Container
                  header={
                    <Header variant="h2" counter={`${completedChecklistCount}/${supplier.checklist.length}`}>
                      Supplier Sourcing Checklist
                    </Header>
                  }
                >
                  <SpaceBetween size="m">
                    <ProgressBar
                      value={checklistPct}
                      label="Readiness Progress"
                      status={checklistPct === 100 ? 'success' : 'in-progress'}
                    />
                    <SpaceBetween size="s">
                      {supplier.checklist.map((item) => (
                        <Checkbox
                          key={item.id}
                          checked={Boolean(checkedItems[item.id])}
                          onChange={({ detail }) =>
                            setCheckedItems((prev) => ({ ...prev, [item.id]: detail.checked }))
                          }
                        >
                          <SpaceBetween direction="horizontal" size="xs">
                            <Box fontWeight="bold">{item.label}</Box>
                            <Badge color={item.priority === 'Required' ? 'red' : 'grey'}>
                              {item.priority}
                            </Badge>
                          </SpaceBetween>
                          <Box variant="small" color="text-body-secondary">
                            {item.detail}
                          </Box>
                        </Checkbox>
                      ))}
                    </SpaceBetween>
                  </SpaceBetween>
                </Container>
              </Grid>
            ),
          },
        ]}
      />
    </SpaceBetween>
  );
}
