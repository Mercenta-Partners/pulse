import Box from '@cloudscape-design/components/box';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { getMarketplaceMeta, type Marketplace } from '../services/apiService.ts';
import { MERCENTA_ASSETS, type ThemeMode } from '../theme/mercentaTheme.ts';

interface BrandMarkFooterProps {
  themeMode: ThemeMode;
  marketplace: Marketplace;
}

export default function BrandMarkFooter({ themeMode, marketplace }: BrandMarkFooterProps) {
  const isDark = themeMode === 'dark';
  const pulseLogoSrc = isDark
    ? MERCENTA_ASSETS.pulseLogoDarkBg
    : MERCENTA_ASSETS.pulseLogoLightBg;
  const parentLogoSrc = isDark ? MERCENTA_ASSETS.logoDarkBg : MERCENTA_ASSETS.logoLightBg;
  const meta = getMarketplaceMeta(marketplace);

  return (
    <Container>
      <ColumnLayout columns={2} variant="text-grid">
        <SpaceBetween size="xxs">
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <img
                src={pulseLogoSrc}
                alt="Pulse"
                style={{
                  height: 26,
                  width: 'auto',
                  maxWidth: '100%',
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: isDark ? '#A3A3A3' : '#666666',
                  whiteSpace: 'nowrap',
                }}
              >
                by Mercenta
              </span>
            </div>
            <span
              aria-hidden="true"
              style={{
                width: 1,
                height: 20,
                background: isDark ? '#2E2E2E' : '#DCDCDC',
                flexShrink: 0,
              }}
            />
            <img
              src={parentLogoSrc}
              alt="Mercenta Partners — Global Brands. UK Distribution. Smarter Growth."
              style={{
                height: 24,
                width: 'auto',
                maxWidth: '100%',
                objectFit: 'contain',
                display: 'block',
                flexShrink: 0,
              }}
            />
          </div>
          <Box variant="small" color="text-body-secondary">
            Global Brands. UK Distribution. Smarter Growth.
          </Box>
        </SpaceBetween>
        <Box textAlign="right" padding={{ top: 'xxs' }}>
          <SpaceBetween size="xxxs">
            <Box variant="small" fontWeight="bold">
              Active Marketplace: {meta.country} · {meta.domain} ({meta.currencyCode})
            </Box>
            <SpaceBetween direction="horizontal" size="s">
              <Link external href="mailto:hello@mercenta.co.uk" variant="secondary">
                hello@mercenta.co.uk
              </Link>
              <Link external href="https://mercenta.co.uk" variant="secondary">
                mercenta.co.uk
              </Link>
              <Link external href="https://mercenta.co.uk/support" variant="secondary">Help Centre</Link>
              <Link external href="https://mercenta.co.uk/support/topics/pulse" variant="secondary">Pulse Help</Link>
              <Link external href="https://mercenta.co.uk/privacy" variant="secondary">Privacy</Link>
              <Link external href="https://mercenta.co.uk/terms" variant="secondary">
                Terms
              </Link>
            </SpaceBetween>
          </SpaceBetween>
        </Box>
      </ColumnLayout>
    </Container>
  );
}
