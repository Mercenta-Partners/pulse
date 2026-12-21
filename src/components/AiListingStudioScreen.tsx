import Badge from '@cloudscape-design/components/badge';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import FormField from '@cloudscape-design/components/form-field';
import Grid from '@cloudscape-design/components/grid';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import Textarea from '@cloudscape-design/components/textarea';
import { useMemo, useState } from 'react';
import {
  generateStudioBlueprint,
  getProducts,
  type AppMode,
  type Marketplace,
} from '../services/apiService.ts';

interface AiListingStudioScreenProps {
  marketplace: Marketplace;
  appMode: AppMode;
  selectedAsin: string;
  onSelectAsin: (asin: string) => void;
  hasAiKey: boolean;
  onNotify: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export default function AiListingStudioScreen({
  marketplace,
  appMode,
  selectedAsin,
  onSelectAsin,
  hasAiKey,
  onNotify,
}: AiListingStudioScreenProps) {
  const products = useMemo(() => getProducts(marketplace), [marketplace]);
  const [customAngle, setCustomAngle] = useState('');
  const [generationCount, setGenerationCount] = useState(1);

  const blueprint = useMemo(
    () => generateStudioBlueprint(selectedAsin, marketplace, appMode, customAngle, hasAiKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedAsin, marketplace, appMode, customAngle, hasAiKey, generationCount]
  );

  const productOptions: SelectProps.Option[] = useMemo(
    () =>
      products.map((p) => ({
        label: `${p.asin} — ${p.title.slice(0, 62)}${p.title.length > 62 ? '...' : ''}`,
        value: p.asin,
      })),
    [products]
  );

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`Copied ${label} to clipboard.`, 'success');
    } catch {
      onNotify(`${label} ready to copy.`, 'info');
    }
  };

  return (
    <SpaceBetween size="l">
      <Header
        variant="h1"
        description={`Generate Niche SWOT, entry barriers, and SEO-optimised listing copy adapted automatically for ${
          appMode === 'FBA' ? 'FBA Seller Mode (direct conversion)' : 'Vendor 1P Wholesale Mode (retail distribution)'
        }.`}
        actions={
          <Button
            variant="primary"
            iconName="refresh"
            onClick={() => {
              setGenerationCount((c) => c + 1);
              onNotify(`Regenerated ${appMode === 'FBA' ? 'FBA Seller' : 'Vendor 1P'} blueprint for ${blueprint.asin}.`, 'success');
            }}
          >
            Regenerate Blueprint
          </Button>
        }
      >
        AI Listing &amp; Niche Studio
      </Header>

      <Container header={<Header variant="h2">Listing Studio Inputs</Header>}>
        <Grid gridDefinition={[{ colspan: { default: 12, l: 6 } }, { colspan: { default: 12, l: 6 } }]}>
          <FormField label="Target Product / Niche ASIN">
            <Select
              selectedOption={productOptions.find((o) => o.value === blueprint.asin) ?? productOptions[0]}
              onChange={({ detail }) => {
                if (detail.selectedOption.value) onSelectAsin(detail.selectedOption.value);
              }}
              options={productOptions}
              filteringType="auto"
            />
          </FormField>
          <FormField label="Positioning Angle (optional)">
            <Input
              value={customAngle}
              onChange={({ detail }) => setCustomAngle(detail.value)}
              placeholder={
                appMode === 'FBA'
                  ? 'e.g. Eco Gift Edition, Compact Travel Kit...'
                  : 'e.g. UK Retail Exclusive, Case-Pack 12...'
              }
            />
          </FormField>
        </Grid>
        <Box padding={{ top: 'xs' }} variant="small" color="text-body-secondary">
          {blueprint.sourceLabel} · Active Mode: <strong>{appMode === 'FBA' ? 'FBA Seller Mode' : 'Vendor 1P Wholesale Mode'}</strong>
        </Box>
      </Container>

      <Container header={<Header variant="h2">Niche SWOT Analysis</Header>}>
        <SpaceBetween size="m">
          <Box color="text-body-secondary">{blueprint.nicheSummary}</Box>
          <ColumnLayout columns={2}>
            <Container header={<Header variant="h3">Strengths</Header>}>
              <SpaceBetween size="xs">
                {blueprint.swot.strengths.map((s, i) => (
                  <StatusIndicator key={i} type="success">
                    {s}
                  </StatusIndicator>
                ))}
              </SpaceBetween>
            </Container>
            <Container header={<Header variant="h3">Weaknesses</Header>}>
              <SpaceBetween size="xs">
                {blueprint.swot.weaknesses.map((w, i) => (
                  <StatusIndicator key={i} type="warning">
                    {w}
                  </StatusIndicator>
                ))}
              </SpaceBetween>
            </Container>
            <Container header={<Header variant="h3">Opportunities</Header>}>
              <SpaceBetween size="xs">
                {blueprint.swot.opportunities.map((o, i) => (
                  <StatusIndicator key={i} type="info">
                    {o}
                  </StatusIndicator>
                ))}
              </SpaceBetween>
            </Container>
            <Container header={<Header variant="h3">Threats</Header>}>
              <SpaceBetween size="xs">
                {blueprint.swot.threats.map((t, i) => (
                  <StatusIndicator key={i} type="error">
                    {t}
                  </StatusIndicator>
                ))}
              </SpaceBetween>
            </Container>
          </ColumnLayout>
        </SpaceBetween>
      </Container>

      <Grid gridDefinition={[{ colspan: { default: 12, l: 5 } }, { colspan: { default: 12, l: 7 } }]}>
        <Container header={<Header variant="h2">Entry Barriers &amp; Channel Play</Header>}>
          <SpaceBetween size="m">
            {blueprint.entryBarriers.map((b) => (
              <SpaceBetween key={b.factor} size="xxxs">
                <SpaceBetween direction="horizontal" size="xs">
                  <Box fontWeight="bold">{b.factor}</Box>
                  <Badge color={b.level === 'High' ? 'red' : b.level === 'Medium' ? 'blue' : 'green'}>
                    {b.level} Barrier
                  </Badge>
                </SpaceBetween>
                <Box variant="small" color="text-body-secondary">
                  {b.note}
                </Box>
              </SpaceBetween>
            ))}
            <Box>
              <Box variant="awsui-key-label">Estimated Capital Requirement</Box>
              <Box fontWeight="bold">{blueprint.capitalEstimate}</Box>
            </Box>
            <Box>
              <Box variant="awsui-key-label">Recommended Go-to-Market Play</Box>
              <Box>{blueprint.recommendedChannelPlay}</Box>
            </Box>
          </SpaceBetween>
        </Container>

        <Container
          header={
            <Header
              variant="h2"
              actions={
                <Button
                  iconName="copy"
                  onClick={() =>
                    copyText(
                      'Title & Bullet Points',
                      `${blueprint.optimizedTitle}\n\n${blueprint.optimizedBullets.map((b) => `• ${b}`).join('\n')}`
                    )
                  }
                >
                  Copy All Copy
                </Button>
              }
            >
              SEO-Optimised Title &amp; Bullet Points
            </Header>
          }
        >
          <SpaceBetween size="m">
            <FormField
              label={`Optimised Title (${blueprint.optimizedTitle.length} / 200 chars)`}
              secondaryControl={
                <Button variant="inline-link" onClick={() => copyText('Title', blueprint.optimizedTitle)}>
                  Copy
                </Button>
              }
            >
              <Input readOnly value={blueprint.optimizedTitle} />
            </FormField>

            <FormField label="Optimised Bullet Points (5)">
              <SpaceBetween size="xs">
                {blueprint.optimizedBullets.map((bullet, idx) => (
                  <Textarea key={idx} readOnly rows={2} value={bullet} />
                ))}
              </SpaceBetween>
            </FormField>

            <FormField
              label={`Backend Search Terms (${blueprint.backendSearchTerms.length} / 249 bytes)`}
              secondaryControl={
                <Button
                  variant="inline-link"
                  onClick={() => copyText('Backend Search Terms', blueprint.backendSearchTerms)}
                >
                  Copy
                </Button>
              }
            >
              <Input readOnly value={blueprint.backendSearchTerms} />
            </FormField>
          </SpaceBetween>
        </Container>
      </Grid>
    </SpaceBetween>
  );
}
