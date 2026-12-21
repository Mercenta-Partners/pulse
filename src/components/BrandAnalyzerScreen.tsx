import Autosuggest from '@cloudscape-design/components/autosuggest';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import PieChart from '@cloudscape-design/components/pie-chart';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table from '@cloudscape-design/components/table';
import { useEffect, useMemo, useState } from 'react';
import {
  exportBrandAuditCsv,
  formatCompactCurrency,
  formatCurrency,
  getBrandAudit,
  getBrands,
  type Marketplace,
  type Product,
} from '../services/apiService.ts';
import { ProductThumbnail } from './Sparkline.tsx';

interface BrandAnalyzerScreenProps {
  marketplace: Marketplace;
  onNotify: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  onOpenCalculator: (asin: string) => void;
  onOpenKeywords: (asin: string) => void;
  onOpenReviews: (asin: string) => void;
}

export default function BrandAnalyzerScreen({
  marketplace,
  onNotify,
  onOpenCalculator,
  onOpenKeywords,
  onOpenReviews,
}: BrandAnalyzerScreenProps) {
  const brands = useMemo(() => getBrands(marketplace), [marketplace]);
  const [searchValue, setSearchValue] = useState<string>(brands[0] ?? '');
  const [selectedBrand, setSelectedBrand] = useState<string>(brands[0] ?? '');

  useEffect(() => {
    if (!brands.includes(selectedBrand)) {
      setSelectedBrand(brands[0] ?? '');
      setSearchValue(brands[0] ?? '');
    }
  }, [brands, selectedBrand]);

  const audit = useMemo(
    () => getBrandAudit(selectedBrand, marketplace),
    [selectedBrand, marketplace]
  );

  const handleExport = () => {
    if (!audit) return;
    exportBrandAuditCsv(audit);
    onNotify(`Exported Brand Audit CSV for ${audit.brand} (${marketplace}).`, 'success');
  };

  const pieData = useMemo(() => {
    if (!audit) return [];
    return [
      { title: 'Amazon Retail 1P', value: audit.onePSharePct },
      { title: '3P FBA', value: audit.threePFbaSharePct },
      { title: '3P FBM', value: audit.threePFbmSharePct },
    ].filter((d) => d.value > 0);
  }, [audit]);

  return (
    <SpaceBetween size="l">
      <Header
        variant="h1"
        description={`Inspect full brand storefronts, 1P vs. 3P seller fragmentation, and top-performing SKUs on Amazon ${marketplace}.`}
        actions={
          <Button variant="primary" iconName="download" disabled={!audit} onClick={handleExport}>
            Export Brand Audit
          </Button>
        }
      >
        Brand &amp; Storefront Analyzer
      </Header>

      <Container header={<Header variant="h2">Search Brand Catalog</Header>}>
        <SpaceBetween direction="horizontal" size="m">
          <Autosuggest
            value={searchValue}
            onChange={({ detail }) => {
              setSearchValue(detail.value);
              const exactMatch = brands.find(
                (b) => b.toLowerCase() === detail.value.trim().toLowerCase()
              );
              if (exactMatch) setSelectedBrand(exactMatch);
            }}
            onSelect={({ detail }) => {
              setSearchValue(detail.value);
              setSelectedBrand(detail.value);
            }}
            options={brands.map((brand) => ({ value: brand }))}
            enteredTextLabel={(val) => `Analyze brand "${val}"`}
            placeholder="Search brand (e.g. BrewCraft UK, Kettler Home, NordicPaw)..."
            empty="No matching brand in dataset"
          />
          <SpaceBetween direction="horizontal" size="xs">
            {brands.map((brand) => (
              <Button
                key={brand}
                variant={selectedBrand === brand ? 'primary' : 'normal'}
                onClick={() => {
                  setSearchValue(brand);
                  setSelectedBrand(brand);
                }}
              >
                {brand}
              </Button>
            ))}
          </SpaceBetween>
        </SpaceBetween>
      </Container>

      {audit ? (
        <>
          <ColumnLayout columns={4} variant="default">
            <Container header={<Header variant="h3">Total Active SKUs</Header>}>
              <Box fontSize="display-l" fontWeight="bold">
                {audit.totalActiveSkus}
              </Box>
              <Box variant="small" color="text-body-secondary">
                Categories: {audit.categories.join(', ')}
              </Box>
            </Container>

            <Container header={<Header variant="h3">Est. Monthly Brand Revenue</Header>}>
              <Box fontSize="display-l" fontWeight="bold">
                {formatCompactCurrency(audit.totalMonthlyRevenue, marketplace)}
              </Box>
              <Box variant="small" color="text-body-secondary">
                {audit.totalMonthlyUnits.toLocaleString()} units / month
              </Box>
            </Container>

            <Container header={<Header variant="h3">1P vs. 3P Fragmentation</Header>}>
              <Box fontSize="display-l" fontWeight="bold">
                {audit.onePSharePct}% / {100 - audit.onePSharePct}%
              </Box>
              <Box variant="small" color="text-body-secondary">
                Amazon Retail 1P vs. 3P Sellers
              </Box>
            </Container>

            <Container header={<Header variant="h3">Average Rating</Header>}>
              <Box fontSize="display-l" fontWeight="bold">
                {audit.avgRating.toFixed(2)} / 5.0
              </Box>
              <Box variant="small" color="text-body-secondary">
                Avg. LQS {audit.avgLqs}/10 · Buy Box Health {audit.buyBoxHealthPct}%
              </Box>
            </Container>
          </ColumnLayout>

          <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 7 } }]}>
            <Container header={<Header variant="h2">Channel Mix Breakdown</Header>}>
              <PieChart
                data={pieData}
                variant="donut"
                size="medium"
                innerMetricValue={`${audit.totalActiveSkus}`}
                innerMetricDescription="Active SKUs"
                hideFilter
                detailPopoverContent={(datum, sum) => [
                  { key: 'SKU Share', value: `${((datum.value / sum) * 100).toFixed(0)}%` },
                ]}
              />
            </Container>

            <Container header={<Header variant="h2">Storefront Diagnostic Summary</Header>}>
              <KeyValuePairs
                columns={2}
                items={[
                  { label: 'Brand Name', value: audit.brand },
                  { label: 'Average Selling Price', value: formatCurrency(audit.avgPrice, marketplace) },
                  { label: 'Amazon Retail 1P Share', value: `${audit.onePSharePct}% of catalog` },
                  { label: '3P FBA Share', value: `${audit.threePFbaSharePct}% of catalog` },
                  { label: '3P FBM Share', value: `${audit.threePFbmSharePct}% of catalog` },
                  {
                    label: 'Distribution Control',
                    value: (
                      <StatusIndicator
                        type={audit.buyBoxHealthPct >= 75 ? 'success' : audit.buyBoxHealthPct >= 50 ? 'warning' : 'error'}
                      >
                        {audit.buyBoxHealthPct >= 75
                          ? 'Clean & Controlled'
                          : audit.buyBoxHealthPct >= 50
                            ? 'Moderate Leakage'
                            : 'Fragmented — High Opportunity'}
                      </StatusIndicator>
                    ),
                  },
                ]}
              />
            </Container>
          </Grid>

          <Container
            header={
              <Header counter={`(${audit.skus.length})`} description="Ranked by estimated monthly revenue.">
                Top-Performing SKUs for {audit.brand}
              </Header>
            }
          >
            <Table<Product>
              items={audit.skus}
              trackBy="asin"
              variant="embedded"
              stripedRows
              wrapLines
              columnDefinitions={[
                {
                  id: 'title',
                  header: 'Product / ASIN',
                  width: '32%',
                  cell: (item) => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <ProductThumbnail src={item.thumbnailUrl} alt={item.title} size={34} />
                      <div style={{ minWidth: 0 }}>
                        <div className="pulse-clamp-2" style={{ fontWeight: 700, fontSize: 12 }}>
                          {item.title}
                        </div>
                        <div className="pulse-tabular" style={{ fontSize: 11, opacity: 0.72 }}>
                          {item.asin}
                        </div>
                      </div>
                    </div>
                  ),
                },
                { id: 'price', header: 'Price', width: '10%', cell: (item) => <span className="pulse-tabular">{formatCurrency(item.price, marketplace)}</span> },
                { id: 'bsr', header: 'BSR', width: '10%', cell: (item) => <span className="pulse-tabular">#{item.bsr.toLocaleString()}</span> },
                {
                  id: 'salesRev',
                  header: 'Sales / Rev',
                  width: '13%',
                  cell: (item) => (
                    <div className="pulse-tabular">
                      <div style={{ fontWeight: 700 }}>{formatCompactCurrency(item.monthlyRevenue, marketplace)}</div>
                      <div style={{ fontSize: 11, opacity: 0.72 }}>{item.monthlySales.toLocaleString()} u/mo</div>
                    </div>
                  ),
                },
                { id: 'sellerType', header: 'Type', width: '10%', cell: (item) => item.sellerType === 'Amazon Retail 1P' ? '1P Amazon' : item.sellerType },
                {
                  id: 'rating',
                  header: 'Rating',
                  width: '10%',
                  cell: (item) => (
                    <span className="pulse-tabular">
                      {item.rating.toFixed(1)} ({item.reviews.toLocaleString()})
                    </span>
                  ),
                },
                {
                  id: 'actions',
                  header: 'Actions',
                  width: '15%',
                  cell: (item) => (
                    <SpaceBetween direction="horizontal" size="xxs">
                      <Button variant="inline-link" onClick={() => onOpenCalculator(item.asin)}>
                        Margin
                      </Button>
                      <Button variant="inline-link" onClick={() => onOpenKeywords(item.asin)}>
                        Keywords
                      </Button>
                      <Button variant="inline-link" onClick={() => onOpenReviews(item.asin)}>
                        Reviews
                      </Button>
                    </SpaceBetween>
                  ),
                },
              ]}
            />
          </Container>
        </>
      ) : (
        <Container>
          <Box textAlign="center" padding="xl">
            <SpaceBetween size="s">
              <Box variant="h3">No brand found matching &ldquo;{searchValue}&rdquo;</Box>
              <Box color="text-body-secondary">Select one of the available sample brands above to run a full storefront audit.</Box>
            </SpaceBetween>
          </Box>
        </Container>
      )}
    </SpaceBetween>
  );
}
