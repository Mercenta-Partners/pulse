import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Grid from '@cloudscape-design/components/grid';
import Input from '@cloudscape-design/components/input';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useState } from 'react';
import { getMarketplaceMeta, type Marketplace, type Product } from '../services/apiService.ts';

interface WorkspaceHeroSearchProps {
  query: string;
  marketplace: Marketplace;
  activeProduct: Product | null;
  onAnalyze: (rawInput: string) => void;
  onClear: () => void;
}

const QUICK_CHIPS = [
  { label: 'B0C9K8M2UK', value: 'B0C9K8M2UK' },
  { label: 'amazon.co.uk/dp/B09XYZ123', value: 'https://www.amazon.co.uk/dp/B09XYZ123' },
  { label: 'BrewCraft UK', value: 'BrewCraft UK' },
  { label: 'air fryer liners', value: 'air fryer liners' },
];

export default function WorkspaceHeroSearch({
  query,
  marketplace,
  activeProduct,
  onAnalyze,
  onClear,
}: WorkspaceHeroSearchProps) {
  const [inputVal, setInputVal] = useState(query);

  useEffect(() => {
    setInputVal(query);
  }, [query]);

  const mpMeta = getMarketplaceMeta(marketplace);

  return (
    <Container>
      <SpaceBetween size="xs">
        <Grid
          gridDefinition={[
            { colspan: { default: 12, s: 9, l: 10 } },
            { colspan: { default: 12, s: 3, l: 2 } },
          ]}
        >
          <Input
            type="search"
            value={inputVal}
            onChange={({ detail }) => setInputVal(detail.value)}
            onKeyDown={({ detail }) => {
              if (detail.key === 'Enter') onAnalyze(inputVal);
            }}
            placeholder={`Paste Amazon URL (${mpMeta.domain}/dp/B0...), ASIN, keyword, or brand...`}
            ariaLabel="Amazon URL, ASIN, keyword, or brand lookup"
            clearAriaLabel="Clear search"
          />
          <SpaceBetween direction="horizontal" size="xs">
            <Button
              variant="primary"
              iconName="search"
              fullWidth
              onClick={() => onAnalyze(inputVal)}
            >
              Analyze
            </Button>
            {query.trim().length > 0 && (
              <Button iconName="close" ariaLabel="Reset search" onClick={onClear} />
            )}
          </SpaceBetween>
        </Grid>

        <SpaceBetween direction="horizontal" size="xs" alignItems="center">
          <Box variant="small" color="text-body-secondary">
            Quick lookup:
          </Box>
          {QUICK_CHIPS.map((chip) => (
            <Button
              key={chip.label}
              variant="inline-link"
              onClick={() => {
                setInputVal(chip.value);
                onAnalyze(chip.value);
              }}
            >
              {chip.label}
            </Button>
          ))}
        </SpaceBetween>

        {activeProduct?.isSimulated && (
          <Box variant="small" color="text-body-secondary">
            Showing estimated metrics for unlisted ASIN <strong>{activeProduct.asin}</strong> on{' '}
            <strong>{mpMeta.domain}</strong>.
          </Box>
        )}
      </SpaceBetween>
    </Container>
  );
}
