import React, { useState } from 'react';
import { Legend } from 'recharts';
import type { Props as LegendProps } from 'recharts/types/component/Legend';
import { Box, IconButton, useMediaQuery, useTheme } from '@mui/material';
import { ExpandLess, ExpandMore } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';

interface CollapsibleLegendProps extends Omit<LegendProps, 'content'> {
  onClick?: (data: any) => void;
  formatter?: (value: string, entry: any) => React.ReactNode;
}

export const CollapsibleLegend: React.FC<CollapsibleLegendProps> = ({
  onClick,
  formatter,
  ...legendProps
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  // Collapsed by default on all screen sizes
  const [isExpanded, setIsExpanded] = useState(false);
  const { t } = useTranslation();

  // Always use collapsible legend for multi-device comparison mode
  // Position absolutely so expanded legend doesn't affect chart size
  return (
    <Legend
      wrapperStyle={{ bottom: 0, width: '100%', height: 'auto' }}
      content={(props) => {
        const { payload } = props;
        if (!payload || payload.length === 0) return null;

        return (
          <Box sx={{ 
            position: 'relative',
            width: '100%', 
          }}>
            {/* Collapsed header bar - always visible, takes minimal space */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                py: 0.5,
                backgroundColor: 'rgba(255,255,255,0.95)',
                borderTop: '1px solid #eee',
              }}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <Box component="span" sx={{ fontSize: { xs: '11px', md: '13px' }, color: 'text.secondary', mr: 0.5 }}>
                {t('common.legend')} ({payload.length})
              </Box>
              <IconButton size="small" sx={{ p: 0 }}>
                {isExpanded ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
              </IconButton>
            </Box>
            {/* Expanded content - positioned absolutely to overlay chart */}
            {isExpanded && (
              <Box
                sx={{
                  position: 'absolute',
                  bottom: '100%',
                  left: 0,
                  right: 0,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  borderTop: '1px solid #eee',
                  boxShadow: '0 -2px 8px rgba(0,0,0,0.1)',
                  zIndex: 10,
                }}
              >
                <Box
                  component="ul"
                  sx={{
                    padding: { xs: '4px 8px', md: '8px 16px' },
                    margin: 0,
                    textAlign: 'center',
                    listStyle: 'none',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    gap: { xs: '4px 8px', md: '6px 12px' },
                  }}
                >
                  {payload.map((entry, index) => {
                    const color = entry.inactive ? '#ccc' : entry.color;
                    return (
                      <Box
                        component="li"
                        key={`legend-item-${index}`}
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          cursor: 'pointer',
                          fontSize: { xs: '11px', md: '13px' },
                        }}
                        onClick={() => onClick?.(entry)}
                      >
                        <Box
                          component="svg"
                          sx={{ 
                            width: { xs: 10, md: 14 }, 
                            height: { xs: 10, md: 14 }, 
                            mr: 0.5, 
                            flexShrink: 0 
                          }}
                          viewBox="0 0 32 32"
                        >
                          <path
                            strokeWidth="4"
                            fill="none"
                            stroke={color}
                            d="M0,16h10.666666666666666 A5.333333333333333,5.333333333333333,0,1,1,21.333333333333332,16 H32M21.333333333333332,16 A5.333333333333333,5.333333333333333,0,1,1,10.666666666666666,16"
                          />
                        </Box>
                        {formatter ? formatter(entry.value ?? '', entry) : (
                          <span style={{ color }}>{entry.value}</span>
                        )}
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            )}
          </Box>
        );
      }}
      {...legendProps}
    />
  );
};
