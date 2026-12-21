import Badge from '@cloudscape-design/components/badge';
import BarChart from '@cloudscape-design/components/bar-chart';
import Box from '@cloudscape-design/components/box';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import FormField from '@cloudscape-design/components/form-field';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import ProgressBar from '@cloudscape-design/components/progress-bar';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Table from '@cloudscape-design/components/table';
import { useMemo } from 'react';
import {
  getProducts,
  getReviewAnalysis,
  type AppMode,
  type FailureReason,
  type Marketplace,
} from '../services/apiService.ts';

interface ReviewInsightsScreenProps {
  marketplace: Marketplace;
  appMode: AppMode;
  selectedAsin: string;
  onSelectAsin: (asin: string) => void;
}

export default function ReviewInsightsScreen({
  marketplace,
  appMode,
  selectedAsin,
  onSelectAsin,
}: ReviewInsightsScreenProps) {
  const products = useMemo(() => getProducts(marketplace), [marketplace]);
  const analysis = useMemo(
    () => getReviewAnalysis(selectedAsin, marketplace),
    [selectedAsin, marketplace]
  );

  const productOptions: SelectProps.Option[] = useMemo(
    () =>
      products.map((p) => ({
        label: `${p.asin} — ${p.title.slice(0, 62)}${p.title.length > 62 ? '...' : ''}`,
        value: p.asin,
        description: `${p.rating.toFixed(1)}★ · ${p.reviews.toLocaleString()} reviews`,
      })),
    [products]
  );

  return (
    <SpaceBetween size="l">
      <Header
        variant="h1"
        description={`Sentiment mining, 1–3 star failure reasons, and product improvement briefs tailored for ${
          appMode === 'FBA' ? 'FBA Seller differentiation' : 'Vendor 1P retail quality & return reduction'
        }.`}
      >
        Review &amp; Customer Pain-Point Analyzer
      </Header>

      <Container header={<Header variant="h2">Select Product to Analyze</Header>}>
        <FormField label="ASIN & Listing" stretch>
          <Select
            selectedOption={productOptions.find((o) => o.value === analysis.asin) ?? productOptions[0]}
            onChange={({ detail }) => {
              if (detail.selectedOption.value) onSelectAsin(detail.selectedOption.value);
            }}
            options={productOptions}
            filteringType="auto"
          />
        </FormField>
      </Container>

      <ColumnLayout columns={4}>
        <Container header={<Header variant="h3">Average Rating</Header>}>
          <Box fontSize="display-l" fontWeight="bold">
            {analysis.avgRating.toFixed(1)} / 5.0
          </Box>
          <Box variant="small" color="text-body-secondary">
            {analysis.totalReviews.toLocaleString()} verified reviews
          </Box>
        </Container>
        <Container header={<Header variant="h3">Positive Sentiment</Header>}>
          <Box fontSize="display-l" fontWeight="bold">
            {analysis.positiveSentimentPct}%
          </Box>
          <StatusIndicator type="success">4–5 star praise</StatusIndicator>
        </Container>
        <Container header={<Header variant="h3">Neutral Sentiment</Header>}>
          <Box fontSize="display-l" fontWeight="bold">
            {analysis.neutralSentimentPct}%
          </Box>
          <StatusIndicator type="info">3 star mixed feedback</StatusIndicator>
        </Container>
        <Container header={<Header variant="h3">Negative Sentiment</Header>}>
          <Box fontSize="display-l" fontWeight="bold">
            {analysis.negativeSentimentPct}%
          </Box>
          <StatusIndicator type="error">1–2 star defect/return risk</StatusIndicator>
        </Container>
      </ColumnLayout>

      <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 7 } }]}>
        <Container header={<Header variant="h2">Star Rating Distribution</Header>}>
          <BarChart
            height={240}
            hideFilter
            xTitle="Rating Tier"
            yTitle="Share of Reviews (%)"
            series={[
              {
                title: 'Percentage',
                type: 'bar',
                data: analysis.starBreakdown.map((b) => ({ x: b.stars, y: b.pct })),
              },
            ]}
          />
        </Container>

        <Container header={<Header variant="h2">Product Improvement Opportunities</Header>}>
          <SpaceBetween size="m">
            <Box color="text-body-secondary">
              {appMode === 'FBA'
                ? 'Prioritise these spec upgrades in your next factory batch to capture 5-star reviews and out-convert incumbents:'
                : 'Address these recurring complaint drivers prior to scaling Vendor Central PO replenishment to lower damage & return chargebacks:'}
            </Box>
            <SpaceBetween size="s">
              {analysis.improvementOpportunities.map((opp, idx) => (
                <Container key={idx}>
                  <SpaceBetween direction="horizontal" size="xs">
                    <Badge color="blue">#{idx + 1}</Badge>
                    <Box>{opp}</Box>
                  </SpaceBetween>
                </Container>
              ))}
            </SpaceBetween>
          </SpaceBetween>
        </Container>
      </Grid>

      <ColumnLayout columns={2}>
        <Container header={<Header variant="h2">Top Positive Review Themes</Header>}>
          <SpaceBetween size="m">
            {analysis.positiveThemes.map((t) => (
              <SpaceBetween key={t.theme} size="xxs">
                <ProgressBar
                  value={t.mentionsPct}
                  label={t.theme}
                  status="success"
                  additionalInfo={`${t.mentionsPct}% of positive mentions`}
                />
                <Box variant="small" color="text-body-secondary">
                  &ldquo;{t.sampleQuote}&rdquo;
                </Box>
              </SpaceBetween>
            ))}
          </SpaceBetween>
        </Container>

        <Container header={<Header variant="h2">Top Negative Review Themes</Header>}>
          <SpaceBetween size="m">
            {analysis.negativeThemes.map((t) => (
              <SpaceBetween key={t.theme} size="xxs">
                <ProgressBar
                  value={t.mentionsPct}
                  label={t.theme}
                  status="error"
                  additionalInfo={`${t.mentionsPct}% of critical mentions`}
                />
                <Box variant="small" color="text-body-secondary">
                  &ldquo;{t.sampleQuote}&rdquo;
                </Box>
              </SpaceBetween>
            ))}
          </SpaceBetween>
        </Container>
      </ColumnLayout>

      <Container
        header={
          <Header
            counter={`(${analysis.failureReasons.length})`}
            description="Extracted root causes driving 1–3 star ratings and customer returns."
          >
            1–3 Star Customer Complaints &amp; Failure Reasons
          </Header>
        }
      >
        <Table<FailureReason>
          items={analysis.failureReasons}
          trackBy="id"
          variant="embedded"
          stripedRows
          wrapLines
          columnDefinitions={[
            { id: 'issue', header: 'Failure Reason', width: '19%', cell: (item) => <Box fontWeight="bold">{item.issue}</Box> },
            { id: 'frequencyPct', header: 'Share', width: '9%', cell: (item) => <span className="pulse-tabular">{item.frequencyPct}%</span> },
            { id: 'starRange', header: 'Stars', width: '9%', cell: (item) => <span className="pulse-tabular">{item.starRange}</span> },
            {
              id: 'severity',
              header: 'Severity',
              width: '12%',
              cell: (item) => (
                <StatusIndicator
                  type={item.severity === 'High' ? 'error' : item.severity === 'Medium' ? 'warning' : 'info'}
                >
                  {item.severity}
                </StatusIndicator>
              ),
            },
            { id: 'sampleQuote', header: 'Customer Quote', width: '28%', cell: (item) => `"${item.sampleQuote}"` },
            { id: 'businessImpact', header: 'Business Impact', width: '23%', cell: (item) => item.businessImpact },
          ]}
        />
      </Container>
    </SpaceBetween>
  );
}
