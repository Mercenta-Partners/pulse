import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import LineChart from '@cloudscape-design/components/line-chart';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table from '@cloudscape-design/components/table';
import { useEffect, useMemo, useState } from 'react';
import {
  exportWatchlistCsv,
  formatCurrency,
  getCurrencySymbol,
  getHistorySeries,
  getProducts,
  type Marketplace,
  type Product,
} from '../services/apiService.ts';
import { ProductThumbnail } from './Sparkline.tsx';

interface AlertsTrackerScreenProps {
  marketplace: Marketplace;
  focusedAsin: string;
  watchlistAsins: string[];
  onToggleTrack: (product: Product) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export default function AlertsTrackerScreen({
  marketplace,
  focusedAsin,
  watchlistAsins,
  onToggleTrack,
  onNotify,
}: AlertsTrackerScreenProps) {
  const allProducts = useMemo(() => getProducts(marketplace), [marketplace]);
  const trackedProducts = useMemo(
    () => allProducts.filter((p) => watchlistAsins.includes(p.asin)),
    [allProducts, watchlistAsins]
  );

  const [severityFilter, setSeverityFilter] = useState<SelectProps.Option>({
    label: 'All Alert Levels',
    value: 'ALL',
  });
  const [acknowledgedAsins, setAcknowledgedAsins] = useState<string[]>([]);
  const [quickAddOption, setQuickAddOption] = useState<SelectProps.Option | null>(null);
  const [selectedAsin, setSelectedAsin] = useState<string>(
    focusedAsin || trackedProducts[0]?.asin || allProducts[0]?.asin || ''
  );

  useEffect(() => {
    if (focusedAsin && allProducts.some((p) => p.asin === focusedAsin)) {
      setSelectedAsin(focusedAsin);
    }
  }, [focusedAsin, allProducts]);

  const filteredTracked = useMemo(() => {
    if (!severityFilter.value || severityFilter.value === 'ALL') return trackedProducts;
    return trackedProducts.filter((p) => p.alertSeverity === severityFilter.value);
  }, [trackedProducts, severityFilter]);

  const activeProduct =
    trackedProducts.find((p) => p.asin === selectedAsin) ??
    allProducts.find((p) => p.asin === selectedAsin) ??
    allProducts[0];

  const history = useMemo(
    () => getHistorySeries(activeProduct.asin, marketplace),
    [activeProduct.asin, marketplace]
  );

  const untrackedOptions: SelectProps.Option[] = useMemo(
    () =>
      allProducts
        .filter((p) => !watchlistAsins.includes(p.asin))
        .map((p) => ({ label: `${p.asin} — ${p.title.slice(0, 48)}`, value: p.asin })),
    [allProducts, watchlistAsins]
  );

  const symbol = getCurrencySymbol(marketplace);
  const highAlertCount = trackedProducts.filter(
    (p) => p.alertSeverity === 'high' && !acknowledgedAsins.includes(p.asin)
  ).length;
  const lowStockCount = trackedProducts.filter(
    (p) => p.estimatedStockUnits / Math.max(1, p.dailyBurnRate) < 15
  ).length;

  return (
    <SpaceBetween size="m">
      <Header
        variant="h1"
        description={`Track live price moves, estimated competitor stock & daily burn rates, and Buy Box / hijacker alerts on Amazon ${marketplace}.`}
        actions={
          <Button
            iconName="download"
            disabled={trackedProducts.length === 0}
            onClick={() => {
              exportWatchlistCsv(trackedProducts, marketplace);
              onNotify(`Exported ${trackedProducts.length} tracked ASINs to CSV.`, 'success');
            }}
          >
            Export Watchlist CSV
          </Button>
        }
      >
        Product, Stock &amp; Buy Box Alerts Tracker
      </Header>

      <ColumnLayout columns={4}>
        <Container>
          <Box variant="awsui-key-label">Tracked Watchlist</Box>
          <Box fontSize="heading-xl" fontWeight="bold">
            {trackedProducts.length}
          </Box>
          <Box variant="small" color="text-body-secondary">
            Active ASINs in {marketplace}
          </Box>
        </Container>
        <Container>
          <Box variant="awsui-key-label">Critical Alerts</Box>
          <Box fontSize="heading-xl" fontWeight="bold">
            {highAlertCount}
          </Box>
          <StatusIndicator type={highAlertCount > 0 ? 'error' : 'success'}>
            {highAlertCount > 0 ? 'Action needed' : 'All clear'}
          </StatusIndicator>
        </Container>
        <Container>
          <Box variant="awsui-key-label">Stockout Warnings</Box>
          <Box fontSize="heading-xl" fontWeight="bold">
            {lowStockCount}
          </Box>
          <Box variant="small" color="text-body-secondary">
            &lt; 15 days cover
          </Box>
        </Container>
        <Container>
          <Box variant="awsui-key-label">Active Chart Focus</Box>
          <Box fontSize="heading-l" fontWeight="bold">
            {activeProduct.asin}
          </Box>
          <Box variant="small" color="text-body-secondary">
            {activeProduct.buyBoxWinner}
          </Box>
        </Container>
      </ColumnLayout>

      <Container
        header={
          <Header
            counter={`(${filteredTracked.length})`}
            description="Select any row to inspect its 30-day Price History, Sales Rank trend, and 1P vs. 3P Buy Box win-rate."
            actions={
              <SpaceBetween direction="horizontal" size="xs">
                <Select
                  selectedOption={quickAddOption}
                  onChange={({ detail }) => setQuickAddOption(detail.selectedOption)}
                  options={untrackedOptions}
                  placeholder="Quick add ASIN..."
                  empty="All ASINs tracked"
                />
                <Button
                  disabled={!quickAddOption?.value}
                  onClick={() => {
                    const target = allProducts.find((p) => p.asin === quickAddOption?.value);
                    if (target) {
                      onToggleTrack(target);
                      setQuickAddOption(null);
                    }
                  }}
                >
                  Add
                </Button>
                <Select
                  selectedOption={severityFilter}
                  onChange={({ detail }) => setSeverityFilter(detail.selectedOption)}
                  options={[
                    { label: 'All Alert Levels', value: 'ALL' },
                    { label: 'High Severity', value: 'high' },
                    { label: 'Medium Severity', value: 'medium' },
                    { label: 'Low Severity', value: 'low' },
                    { label: 'Healthy Only', value: 'none' },
                  ]}
                />
              </SpaceBetween>
            }
          >
            Saved Watchlist &amp; Alert Feed
          </Header>
        }
      >
        <Table<Product>
          items={filteredTracked}
          trackBy="asin"
          variant="embedded"
          stripedRows
          wrapLines
          selectionType="single"
          selectedItems={activeProduct ? [activeProduct] : []}
          onSelectionChange={({ detail }) => {
            const picked = detail.selectedItems[0];
            if (picked) setSelectedAsin(picked.asin);
          }}
          empty={
            <Box textAlign="center" padding="m">
              <b>No tracked products match this filter.</b>
            </Box>
          }
          columnDefinitions={[
            {
              id: 'product',
              header: 'Product',
              width: '28%',
              cell: (item) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <ProductThumbnail src={item.thumbnailUrl} alt={item.title} size={34} />
                  <div style={{ minWidth: 0 }}>
                    <div className="pulse-tabular" style={{ fontWeight: 700 }}>{item.asin}</div>
                    <div className="pulse-clamp-2" style={{ fontSize: 11, opacity: 0.72 }}>
                      {item.title}
                    </div>
                  </div>
                </div>
              ),
            },
            {
              id: 'priceBsr',
              header: 'Price / BSR',
              width: '13%',
              cell: (item) => (
                <div className="pulse-tabular">
                  <div style={{ fontWeight: 700 }}>{formatCurrency(item.price, marketplace)}</div>
                  <div style={{ fontSize: 11, opacity: 0.72 }}>#{item.bsr.toLocaleString()}</div>
                </div>
              ),
            },
            {
              id: 'stock',
              header: 'Stock & Burn',
              width: '16%',
              cell: (item) => {
                const daysCover = Math.round(item.estimatedStockUnits / Math.max(1, item.dailyBurnRate));
                return (
                  <div className="pulse-tabular">
                    <div>
                      {item.estimatedStockUnits.toLocaleString()} ({item.dailyBurnRate}/d)
                    </div>
                    <StatusIndicator type={daysCover < 15 ? 'error' : daysCover < 30 ? 'warning' : 'success'}>
                      ~{daysCover}d cover
                    </StatusIndicator>
                  </div>
                );
              },
            },
            {
              id: 'alert',
              header: 'Buy Box / Alert',
              width: '28%',
              cell: (item) => {
                if (acknowledgedAsins.includes(item.asin)) {
                  return <StatusIndicator type="success">Acknowledged</StatusIndicator>;
                }
                return (
                  <div>
                    <StatusIndicator
                      type={
                        item.alertSeverity === 'high'
                          ? 'error'
                          : item.alertSeverity === 'medium'
                            ? 'warning'
                            : item.alertSeverity === 'low'
                              ? 'info'
                              : 'success'
                      }
                    >
                      {item.alertType}
                    </StatusIndicator>
                    <div style={{ fontSize: 11, opacity: 0.75, marginTop: 2 }}>
                      {item.alertMessage}
                    </div>
                  </div>
                );
              },
            },
            {
              id: 'actions',
              header: 'Actions',
              width: '15%',
              cell: (item) => (
                <SpaceBetween direction="horizontal" size="xxs">
                  {item.alertSeverity !== 'none' && !acknowledgedAsins.includes(item.asin) && (
                    <Button
                      variant="inline-link"
                      onClick={() => {
                        setAcknowledgedAsins((prev) => [...prev, item.asin]);
                        onNotify(`Alert acknowledged for ${item.asin}.`, 'info');
                      }}
                    >
                      Acknowledge
                    </Button>
                  )}
                  <Button variant="inline-link" onClick={() => onToggleTrack(item)}>
                    Remove
                  </Button>
                </SpaceBetween>
              ),
            },
          ]}
        />
      </Container>

      <Grid gridDefinition={[{ colspan: { default: 12, l: 4 } }, { colspan: { default: 12, l: 4 } }, { colspan: { default: 12, l: 4 } }]}>
        <Container header={<Header variant="h2">30-Day Price History ({activeProduct.asin})</Header>}>
          <LineChart
            height={220}
            hideFilter
            xScaleType="categorical"
            yTitle={`Price (${symbol})`}
            series={[{ title: 'Buy Box Price', type: 'line', data: history.map((pt) => ({ x: pt.date, y: pt.price })) }]}
          />
        </Container>
        <Container header={<Header variant="h2">30-Day Sales Rank (BSR)</Header>}>
          <LineChart
            height={220}
            hideFilter
            xScaleType="categorical"
            yTitle="BSR"
            series={[{ title: 'Sales Rank', type: 'line', data: history.map((pt) => ({ x: pt.date, y: pt.bsr })) }]}
          />
        </Container>
        <Container header={<Header variant="h2">1P vs. 3P Buy Box Win-Rate (%)</Header>}>
          <LineChart
            height={220}
            hideFilter
            xScaleType="categorical"
            yDomain={[0, 100]}
            yTitle="Win Rate (%)"
            series={[
              { title: 'Amazon 1P', type: 'line', data: history.map((pt) => ({ x: pt.date, y: pt.buyBox1pPct })) },
              { title: '3P Sellers', type: 'line', data: history.map((pt) => ({ x: pt.date, y: pt.buyBox3pPct })) },
            ]}
          />
        </Container>
      </Grid>
    </SpaceBetween>
  );
}
