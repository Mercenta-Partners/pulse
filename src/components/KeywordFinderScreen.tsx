import { useCollection } from '@cloudscape-design/collection-hooks';
import Badge from '@cloudscape-design/components/badge';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table, { type TableProps } from '@cloudscape-design/components/table';
import TextFilter from '@cloudscape-design/components/text-filter';
import { useEffect, useMemo, useState } from 'react';
import {
  formatCurrency,
  getKeywordsForQuery,
  getProducts,
  type KeywordRecord,
  type Marketplace,
} from '../services/apiService.ts';

interface KeywordFinderScreenProps {
  marketplace: Marketplace;
  selectedAsin: string;
  onSelectAsin: (asin: string) => void;
  onOpenStudio: (asin: string) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export default function KeywordFinderScreen({
  marketplace,
  selectedAsin,
  onSelectAsin,
  onOpenStudio,
  onNotify,
}: KeywordFinderScreenProps) {
  const products = useMemo(() => getProducts(marketplace), [marketplace]);
  const [queryInput, setQueryInput] = useState(selectedAsin);
  const [activeQuery, setActiveQuery] = useState(selectedAsin);

  useEffect(() => {
    setQueryInput(selectedAsin);
    setActiveQuery(selectedAsin);
  }, [selectedAsin, marketplace]);

  const { activeProduct, keywords, seoGap } = useMemo(
    () => getKeywordsForQuery(activeQuery, marketplace),
    [activeQuery, marketplace]
  );

  const productOptions: SelectProps.Option[] = useMemo(
    () =>
      products.map((p) => ({
        label: `${p.asin} — ${p.title.slice(0, 56)}${p.title.length > 56 ? '...' : ''}`,
        value: p.asin,
      })),
    [products]
  );

  const { items, filteredItemsCount, collectionProps, filterProps } = useCollection(keywords, {
    filtering: {
      empty: <Box textAlign="center">No keywords returned for this query.</Box>,
      noMatch: <Box textAlign="center">No keywords match your filter.</Box>,
    },
    sorting: {
      defaultState: {
        sortingColumn: { sortingField: 'searchVolume' },
        isDescending: true,
      },
    },
  });

  const handleCopyMissing = async () => {
    const text = seoGap.missingHighVolumeKeywords.map((k) => k.keyword).join(', ');
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Copied ${seoGap.missingHighVolumeKeywords.length} missing gap keywords to clipboard.`, 'success');
    } catch {
      onNotify('Prepared missing keyword list for copy.', 'info');
    }
  };

  const columnDefinitions: TableProps.ColumnDefinition<KeywordRecord>[] = [
    {
      id: 'keyword',
      header: 'Keyword / Intent',
      width: '26%',
      cell: (item) => (
        <div>
          <div style={{ fontWeight: 700 }}>{item.keyword}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>{item.intent}</div>
        </div>
      ),
      sortingField: 'keyword',
    },
    {
      id: 'searchVolume',
      header: 'Volume / mo',
      width: '12%',
      cell: (item) => <span className="pulse-tabular" style={{ fontWeight: 700 }}>{item.searchVolume.toLocaleString()}</span>,
      sortingField: 'searchVolume',
    },
    {
      id: 'competingListings',
      header: 'Competing',
      width: '11%',
      cell: (item) => <span className="pulse-tabular">{item.competingListings.toLocaleString()}</span>,
      sortingField: 'competingListings',
    },
    {
      id: 'ranks',
      header: 'Org / Spon Rank',
      width: '13%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div>Org: {item.organicRank ? `#${item.organicRank}` : 'Unranked'}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>Spon: {item.sponsoredRank ? `#${item.sponsoredRank}` : '—'}</div>
        </div>
      ),
      sortingField: 'organicRank',
    },
    {
      id: 'cpcAcos',
      header: 'CPC / BE ACOS',
      width: '13%',
      cell: (item) => (
        <div className="pulse-tabular">
          <div style={{ fontWeight: 700 }}>{formatCurrency(item.suggestedCpc, marketplace)}</div>
          <div style={{ fontSize: 11, opacity: 0.72 }}>ACOS {item.breakEvenAcosPct}%</div>
        </div>
      ),
      sortingField: 'suggestedCpc',
    },
    {
      id: 'opportunityScore',
      header: 'Score',
      width: '11%',
      cell: (item) => (
        <StatusIndicator
          type={item.opportunityScore >= 75 ? 'success' : item.opportunityScore >= 60 ? 'info' : 'warning'}
        >
          <span className="pulse-tabular">{item.opportunityScore}/100</span>
        </StatusIndicator>
      ),
      sortingField: 'opportunityScore',
    },
    {
      id: 'indexed',
      header: 'SEO Status',
      width: '14%',
      cell: (item) => {
        if (item.inTitle) return <StatusIndicator type="success">In Title</StatusIndicator>;
        if (item.inBullets) return <StatusIndicator type="info">In Bullets</StatusIndicator>;
        return <StatusIndicator type="error">Missing Gap</StatusIndicator>;
      },
    },
  ];

  return (
    <SpaceBetween size="l">
      <Header
        variant="h1"
        description={`Reverse-ASIN lookup, PPC bid benchmarks, and listing keyword gap diagnostics for Amazon ${marketplace}.`}
      >
        Keyword, Reverse-ASIN &amp; PPC Bid Finder
      </Header>

      <Container header={<Header variant="h2">Search by ASIN or Seed Keyword</Header>}>
        <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 2 } }]}>
          <Select
            selectedOption={productOptions.find((o) => o.value === activeProduct.asin) ?? productOptions[0]}
            onChange={({ detail }) => {
              if (detail.selectedOption.value) {
                onSelectAsin(detail.selectedOption.value);
                setQueryInput(detail.selectedOption.value);
                setActiveQuery(detail.selectedOption.value);
              }
            }}
            options={productOptions}
            filteringType="auto"
            placeholder="Pick an ASIN"
          />
          <Input
            value={queryInput}
            onChange={({ detail }) => setQueryInput(detail.value)}
            onKeyDown={({ detail }) => {
              if (detail.key === 'Enter') setActiveQuery(queryInput);
            }}
            placeholder="Enter ASIN or seed keyword (e.g. gooseneck kettle)..."
          />
          <Button variant="primary" fullWidth onClick={() => setActiveQuery(queryInput)}>
            Run Lookup
          </Button>
        </Grid>
      </Container>

      <Container
        header={
          <Header
            variant="h2"
            description={seoGap.title}
            actions={
              <SpaceBetween direction="horizontal" size="xs">
                <Button onClick={handleCopyMissing} disabled={seoGap.missingCount === 0}>
                  Copy Missing Keywords
                </Button>
                <Button variant="primary" onClick={() => onOpenStudio(activeProduct.asin)}>
                  Fix in AI Listing Studio
                </Button>
              </SpaceBetween>
            }
          >
            Listing Keyword Gap &amp; SEO Checker ({seoGap.asin})
          </Header>
        }
      >
        <SpaceBetween size="m">
          <ColumnLayout columns={4}>
            <Box>
              <Box variant="awsui-key-label">SEO Coverage Score</Box>
              <ProgressBar
                value={seoGap.seoCoveragePct}
                status={seoGap.seoCoveragePct >= 70 ? 'success' : 'in-progress'}
                additionalInfo={`${seoGap.coveredCount} of ${keywords.length} indexed`}
              />
            </Box>
            <Box>
              <Box variant="awsui-key-label">Covered Keywords</Box>
              <Box fontSize="display-l" fontWeight="bold">
                {seoGap.coveredCount}
              </Box>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Missing High-Volume Gaps</Box>
              <Box fontSize="display-l" fontWeight="bold">
                {seoGap.missingCount}
              </Box>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Est. Missed Monthly Volume</Box>
              <Box fontSize="display-l" fontWeight="bold">
                {seoGap.missedMonthlyVolume.toLocaleString()}
              </Box>
            </Box>
          </ColumnLayout>

          {seoGap.missingHighVolumeKeywords.length > 0 ? (
            <Box>
              <Box variant="awsui-key-label" margin={{ bottom: 'xxs' }}>
                Missing from Title &amp; Bullet Points — Prioritise for Indexing:
              </Box>
              <SpaceBetween direction="horizontal" size="xs">
                {seoGap.missingHighVolumeKeywords.slice(0, 6).map((kw) => (
                  <Badge key={kw.id} color="red">
                    {kw.keyword} ({kw.searchVolume.toLocaleString()}/mo)
                  </Badge>
                ))}
              </SpaceBetween>
            </Box>
          ) : (
            <StatusIndicator type="success">
              All tracked high-volume keywords appear inside this listing&apos;s title or bullets.
            </StatusIndicator>
          )}
        </SpaceBetween>
      </Container>

      <Container
        header={
          <Header
            counter={`(${filteredItemsCount ?? keywords.length})`}
            description={`Showing reverse-ASIN keywords and PPC bid estimates for ${activeProduct.asin}.`}
          >
            Keyword &amp; PPC Bid Intelligence
          </Header>
        }
      >
        <Table
          {...collectionProps}
          columnDefinitions={columnDefinitions}
          items={items}
          trackBy="id"
          variant="embedded"
          stripedRows
          wrapLines
          filter={
            <TextFilter
              {...filterProps}
              filteringPlaceholder="Filter keyword list..."
              countText={`${filteredItemsCount} keywords`}
            />
          }
        />
      </Container>
    </SpaceBetween>
  );
}
