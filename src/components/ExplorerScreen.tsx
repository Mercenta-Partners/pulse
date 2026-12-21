import { useCollection } from '@cloudscape-design/collection-hooks';
import Badge from '@cloudscape-design/components/badge';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import CollectionPreferences, {
  type CollectionPreferencesProps,
} from '@cloudscape-design/components/collection-preferences';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Pagination from '@cloudscape-design/components/pagination';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import TextFilter from '@cloudscape-design/components/text-filter';
import { useEffect, useMemo, useState } from 'react';
import {
  computeNicheKpis,
  formatCompactCurrency,
  formatCurrency,
  getCategories,
  getMarketplaceMeta,
  getProducts,
  type AppMode,
  type Marketplace,
  type Product,
} from '../services/apiService.ts';
import { ProductThumbnail, Sparkline } from './Sparkline.tsx';

interface ExplorerScreenProps {
  marketplace: Marketplace;
  appMode: AppMode;
  globalQuery: string;
  focusedAsin: string;
  watchlistAsins: string[];
  onFocusAsin: (asin: string) => void;
  onToggleTrack: (product: Product) => void;
  onOpenCalculator: (asin: string) => void;
  onOpenKeywords: (asin: string) => void;
  onOpenReviews: (asin: string) => void;
  onClearGlobalSearch: () => void;
}

const ALL_CATEGORIES_OPTION: SelectProps.Option = { label: 'All Categories', value: 'ALL' };
const ALL_SELLER_TYPES_OPTION: SelectProps.Option = { label: 'All Seller Types', value: 'ALL' };

const SELLER_TYPE_OPTIONS: SelectProps.Option[] = [
  ALL_SELLER_TYPES_OPTION,
  { label: 'FBA', value: 'FBA' },
  { label: 'FBM', value: 'FBM' },
  { label: '1P Amazon', value: 'Amazon Retail 1P' },
];

const DEFAULT_COLUMN_DISPLAY: ReadonlyArray<TableProps.ColumnDisplayProperties> = [
  { id: 'product', visible: true },
  { id: 'price', visible: true },
  { id: 'bsr', visible: true },
  { id: 'salesRev', visible: true },
  { id: 'reviews', visible: true },
  { id: 'sellerLqs', visible: true },
  { id: 'actions', visible: true },
];

export default function ExplorerScreen({
  marketplace,
  appMode,
  globalQuery,
  focusedAsin,
  watchlistAsins,
  onFocusAsin,
  onToggleTrack,
  onOpenCalculator,
  onOpenKeywords,
  onOpenReviews,
  onClearGlobalSearch,
}: ExplorerScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<SelectProps.Option>(ALL_CATEGORIES_OPTION);
  const [selectedSellerType, setSelectedSellerType] = useState<SelectProps.Option>(ALL_SELLER_TYPES_OPTION);
  const [preferences, setPreferences] = useState<CollectionPreferencesProps.Preferences>({
    pageSize: 10,
    wrapLines: true,
    stripedRows: true,
    contentDisplay: DEFAULT_COLUMN_DISPLAY,
  });

  const allProducts = useMemo(() => getProducts(marketplace), [marketplace]);
  const categoryOptions = useMemo<SelectProps.Option[]>(
    () => [
      ALL_CATEGORIES_OPTION,
      ...getCategories(marketplace).map((cat) => ({ label: cat, value: cat })),
    ],
    [marketplace]
  );

  const preFilteredProducts = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (selectedCategory.value && selectedCategory.value !== 'ALL' && p.category !== selectedCategory.value) {
        return false;
      }
      if (
        selectedSellerType.value &&
        selectedSellerType.value !== 'ALL' &&
        p.sellerType !== selectedSellerType.value
      ) {
        return false;
      }
      if (q) {
        const matches =
          p.asin.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [allProducts, selectedCategory, selectedSellerType, globalQuery]);

  const { items, actions, filteredItemsCount, collectionProps, filterProps, paginationProps } = useCollection(
    preFilteredProducts,
    {
      filtering: {
        empty: (
          <Box textAlign="center" color="inherit">
            <SpaceBetween size="s">
              <b>No products match your search</b>
              <Button
                onClick={() => {
                  actions.setFiltering('');
                  setSelectedCategory(ALL_CATEGORIES_OPTION);
                  setSelectedSellerType(ALL_SELLER_TYPES_OPTION);
                  onClearGlobalSearch();
                }}
              >
                Reset all filters
              </Button>
            </SpaceBetween>
          </Box>
        ),
        noMatch: (
          <Box textAlign="center" color="inherit">
            <SpaceBetween size="s">
              <b>No matching products found</b>
              <Button onClick={() => actions.setFiltering('')}>Clear table filter</Button>
            </SpaceBetween>
          </Box>
        ),
      },
      pagination: { pageSize: preferences.pageSize ?? 10 },
      sorting: {
        defaultState: {
          sortingColumn: { sortingField: 'monthlyRevenue' },
          isDescending: true,
        },
      },
    }
  );

  useEffect(() => {
    actions.setCurrentPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalQuery, marketplace]);

  const kpis = useMemo(
    () => computeNicheKpis(preFilteredProducts.length > 0 ? preFilteredProducts : allProducts),
    [preFilteredProducts, allProducts]
  );

  const columnDefinitions: TableProps.ColumnDefinition<Product>[] = [
    {
      id: 'product',
      header: 'Product',
      width: '30%',
      cell: (item) => (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, minWidth: 0 }}>
          <div style={{ flex: '0 0 auto' }}>
            <ProductThumbnail src={item.thumbnailUrl} alt={item.title} size={36} />
          </div>
          <div style={{ minWidth: 0, flex: '1 1 auto' }}>
            <div className="pulse-clamp-2" style={{ fontWeight: 700, fontSize: 12 }} title={item.title}>
              {item.title}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 3 }}>
              <Button variant="inline-link" onClick={() => onFocusAsin(item.asin)}>
                <span className="pulse-tabular" style={{ fontWeight: item.asin === focusedAsin ? 800 : 600 }}>
                  {item.asin}
                </span>
              </Button>
              <span style={{ opacity: 0.45 }}>·</span>
              <span style={{ fontSize: 11, opacity: 0.8 }}>{item.brand}</span>
            </div>
          </div>
        </div>
      ),
      sortingField: 'title',
    },
    {
      id: 'price',
      header: 'Price',
      width: '9%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>{formatCurrency(item.price, marketplace)}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>
            {item.priceTrend30dPct >= 0 ? `+${item.priceTrend30dPct}%` : `${item.priceTrend30dPct}%`} 30d
          </div>
        </div>
      ),
      sortingField: 'price',
    },
    {
      id: 'bsr',
      header: 'BSR (30d)',
      width: '11%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>#{item.bsr.toLocaleString()}</div>
          <StatusIndicator type={item.bsrTrend30dPct <= 0 ? 'success' : 'warning'}>
            {item.bsrTrend30dPct <= 0
              ? `▲ ${Math.abs(item.bsrTrend30dPct)}%`
              : `▼ ${item.bsrTrend30dPct}%`}
          </StatusIndicator>
        </div>
      ),
      sortingField: 'bsr',
    },
    {
      id: 'salesRev',
      header: 'Sales / Revenue',
      width: '13%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>{formatCompactCurrency(item.monthlyRevenue, marketplace)}</div>
          <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 2 }}>
            {item.monthlySales.toLocaleString()} units/mo
          </div>
          <Sparkline data={item.salesSparkline} width={58} height={13} />
        </div>
      ),
      sortingField: 'monthlyRevenue',
    },
    {
      id: 'reviews',
      header: 'Reviews',
      width: '9%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>{item.rating.toFixed(1)} ★</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>{item.reviews.toLocaleString()} rev</div>
        </div>
      ),
      sortingField: 'reviews',
    },
    {
      id: 'sellerLqs',
      header: 'Type / LQS',
      width: '12%',
      cell: (item) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <Badge
              color={
                item.sellerType === 'Amazon Retail 1P'
                  ? 'blue'
                  : item.sellerType === 'FBA'
                    ? 'green'
                    : 'grey'
              }
            >
              {item.sellerType === 'Amazon Retail 1P' ? '1P' : item.sellerType}
            </Badge>
            <span className="pulse-tabular" style={{ fontSize: 11, opacity: 0.72 }}>
              {item.sellerCount}s
            </span>
          </div>
          <div className="pulse-tabular" style={{ fontSize: 11, fontWeight: 600 }}>
            LQS {item.lqs}/10
          </div>
        </div>
      ),
      sortingField: 'lqs',
    },
    {
      id: 'actions',
      header: 'Actions',
      width: '16%',
      cell: (item) => {
        const isTracked = watchlistAsins.includes(item.asin);
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <Button variant="inline-link" onClick={() => onOpenCalculator(item.asin)}>
                Margin
              </Button>
              <Button variant="inline-link" onClick={() => onOpenKeywords(item.asin)}>
                Keywords
              </Button>
              <Button variant="inline-link" onClick={() => onOpenReviews(item.asin)}>
                Reviews
              </Button>
            </div>
            <div>
              <Button
                variant={isTracked ? 'normal' : 'primary'}
                onClick={() => onToggleTrack(item)}
                iconName={isTracked ? 'check' : 'add-plus'}
              >
                {isTracked ? 'Tracked' : 'Track'}
              </Button>
            </div>
          </div>
        );
      },
    },
  ];

  const activeColumnDisplay = preferences.contentDisplay ?? DEFAULT_COLUMN_DISPLAY;

  return (
    <SpaceBetween size="m">
      <Header
        variant="h1"
        description={`${getMarketplaceMeta(marketplace).country} (${getMarketplaceMeta(marketplace).domain}) · ${
          appMode === 'FBA' ? 'FBA Seller Mode' : 'Vendor 1P Wholesale Mode'
        }`}
        actions={
          <Button
            onClick={() => {
              actions.setFiltering('');
              setSelectedCategory(ALL_CATEGORIES_OPTION);
              setSelectedSellerType(ALL_SELLER_TYPES_OPTION);
              onClearGlobalSearch();
            }}
          >
            Reset Filters
          </Button>
        }
      >
        Product &amp; Niche Explorer
      </Header>

      {/* Single-Row Sleek Horizontal 5-Column KPI Strip */}
      <ColumnLayout columns={5}>
        <Container>
          <SpaceBetween size="xxxs">
            <Box variant="awsui-key-label">Est. Monthly Sales</Box>
            <Box fontSize="heading-xl" fontWeight="bold">
              <span className="pulse-tabular">{kpis.avgMonthlySales.toLocaleString()}</span>
            </Box>
            <SpaceBetween direction="horizontal" size="xs" alignItems="center">
              <StatusIndicator type={kpis.salesTrendPct >= 0 ? 'success' : 'warning'}>
                {kpis.salesTrendPct >= 0 ? `+${kpis.salesTrendPct}%` : `${kpis.salesTrendPct}%`}
              </StatusIndicator>
              <Sparkline data={kpis.salesSparkline} width={50} height={15} />
            </SpaceBetween>
          </SpaceBetween>
        </Container>

        <Container>
          <SpaceBetween size="xxxs">
            <Box variant="awsui-key-label">Avg. Buy Box Price</Box>
            <Box fontSize="heading-xl" fontWeight="bold">
              <span className="pulse-tabular">{formatCurrency(kpis.avgPrice, marketplace)}</span>
            </Box>
            <StatusIndicator type={kpis.priceTrendPct >= 0 ? 'info' : 'warning'}>
              {kpis.priceTrendPct >= 0 ? `+${kpis.priceTrendPct}%` : `${kpis.priceTrendPct}%`} 30d
            </StatusIndicator>
          </SpaceBetween>
        </Container>

        <Container>
          <SpaceBetween size="xxxs">
            <Box variant="awsui-key-label">Avg. Reviews &amp; Rating</Box>
            <Box fontSize="heading-xl" fontWeight="bold">
              <span className="pulse-tabular">{kpis.avgRating.toFixed(1)} ★</span>
            </Box>
            <Box variant="small" color="text-body-secondary">
              <span className="pulse-tabular">{kpis.avgReviews.toLocaleString()} avg. reviews</span>
            </Box>
          </SpaceBetween>
        </Container>

        <Container>
          <SpaceBetween size="xxxs">
            <Box variant="awsui-key-label">Total Niche Revenue</Box>
            <Box fontSize="heading-xl" fontWeight="bold">
              <span className="pulse-tabular">{formatCompactCurrency(kpis.totalNicheRevenue, marketplace)}</span>
            </Box>
            <SpaceBetween direction="horizontal" size="xs" alignItems="center">
              <Box variant="small" color="text-body-secondary">
                {preFilteredProducts.length} SKUs
              </Box>
              <Sparkline data={kpis.revenueSparkline} width={50} height={15} />
            </SpaceBetween>
          </SpaceBetween>
        </Container>

        <Container>
          <SpaceBetween size="xxxs">
            <Box variant="awsui-key-label">Opportunity Score</Box>
            <Box fontSize="heading-xl" fontWeight="bold">
              <span className="pulse-tabular">{kpis.opportunityScore.toFixed(1)} / 10</span>
            </Box>
            <ProgressBar
              value={kpis.opportunityScore * 10}
              variant="key-value"
              status={kpis.opportunityScore >= 7 ? 'success' : 'in-progress'}
              additionalInfo={
                kpis.opportunityScore >= 7.5
                  ? 'Strong'
                  : kpis.opportunityScore >= 5.5
                    ? 'Balanced'
                    : 'Crowded'
              }
            />
          </SpaceBetween>
        </Container>
      </ColumnLayout>

      <Container
        header={
          <Header
            counter={`(${filteredItemsCount ?? preFilteredProducts.length})`}
            description="7 compact columns fitted to viewport width with vertical dividers. Click any ASIN to focus across every tool."
          >
            Product Database
          </Header>
        }
      >
        <Table
          {...collectionProps}
          columnDefinitions={columnDefinitions}
          columnDisplay={activeColumnDisplay}
          items={items}
          trackBy="asin"
          stripedRows={preferences.stripedRows ?? true}
          wrapLines={preferences.wrapLines ?? true}
          variant="embedded"
          filter={
            <ColumnLayout columns={3}>
              <TextFilter
                {...filterProps}
                filteringPlaceholder="Filter table rows..."
                countText={`${filteredItemsCount} matches`}
              />
              <Select
                selectedOption={selectedCategory}
                onChange={({ detail }) => setSelectedCategory(detail.selectedOption)}
                options={categoryOptions}
                placeholder="Category"
              />
              <Select
                selectedOption={selectedSellerType}
                onChange={({ detail }) => setSelectedSellerType(detail.selectedOption)}
                options={SELLER_TYPE_OPTIONS}
                placeholder="Seller Type"
              />
            </ColumnLayout>
          }
          pagination={<Pagination {...paginationProps} />}
          preferences={
            <CollectionPreferences
              title="Table preferences"
              confirmLabel="Apply"
              cancelLabel="Cancel"
              preferences={preferences}
              onConfirm={({ detail }) => setPreferences(detail)}
              pageSizePreference={{
                title: 'Page size',
                options: [
                  { value: 5, label: '5 products' },
                  { value: 10, label: '10 products' },
                  { value: 20, label: '20 products' },
                ],
              }}
              stripedRowsPreference={{
                label: 'Striped rows',
                description: 'Alternate row shading for easier scanning.',
              }}
              wrapLinesPreference={{
                label: 'Wrap lines',
                description: 'Keep text wrapped cleanly inside columns.',
              }}
              contentDisplayPreference={{
                title: 'Visible columns',
                description: 'Select which columns to display.',
                options: [
                  { id: 'product', label: 'Product', alwaysVisible: true },
                  { id: 'price', label: 'Price' },
                  { id: 'bsr', label: 'BSR (30d)' },
                  { id: 'salesRev', label: 'Sales / Revenue' },
                  { id: 'reviews', label: 'Reviews' },
                  { id: 'sellerLqs', label: 'Type / LQS' },
                  { id: 'actions', label: 'Actions' },
                ],
              }}
            />
          }
        />
      </Container>
    </SpaceBetween>
  );
}
