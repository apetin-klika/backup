import React from 'react';
import { useTranslation } from 'react-i18next';
import { ReadOnlyField } from '../fields/ReadOnlyField';
import { FieldSection } from '../layout/FieldSection';
import { GridLayout } from '../layout/GridLayout';

interface TimestampData {
  seconds?: number;
  nanoseconds?: number;
}

interface MetadataSectionProps {
  id: string;
  searchText?: string;
  createdTime: string | TimestampData;
  updatedTime: string | TimestampData;
  tenantId?: string;
  additionalFields?: Array<{
    label: string;
    value: string;
  }>;
}

export const MetadataSection: React.FC<MetadataSectionProps> = ({
  id,
  searchText,
  createdTime,
  updatedTime,
  tenantId,
  additionalFields = [],
}) => {
  const { t } = useTranslation();

  const formatTimestamp = (timestamp: string | TimestampData): string => {
    try {
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toLocaleString();
      }
      if (timestamp && typeof timestamp === 'object' && 'seconds' in timestamp && timestamp.seconds) {
        return new Date(timestamp.seconds * 1000).toLocaleString();
      }
      return '—';
    } catch (error) {
      console.warn('Failed to format timestamp:', timestamp, error);
      return '—';
    }
  };

  return (
    <FieldSection title={t('common.metadata')} spacing={2}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* ID and Tenant ID */}
        <GridLayout>
          <ReadOnlyField 
            label={t('common.id')} 
            value={id}
            variant="minimal"
          />
          {tenantId && (
            <ReadOnlyField 
              label={t('common.tenantId')} 
              value={tenantId}
              variant="minimal"
            />
          )}
        </GridLayout>

        {/* Search Text */}
        {searchText !== undefined && (
          <ReadOnlyField 
            label={t('common.searchText')} 
            value={searchText}
            variant="minimal"
          />
        )}

        {/* Additional Fields */}
        {additionalFields.length > 0 && (
          <GridLayout>
            {additionalFields.map((field, index) => (
              <ReadOnlyField
                key={index}
                label={field.label}
                value={field.value}
                variant="minimal"
              />
            ))}
          </GridLayout>
        )}

        {/* Timestamps */}
        <GridLayout>
          <ReadOnlyField
            label={t('common.createdTime')}
            value={formatTimestamp(createdTime)}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('common.updatedTime')}
            value={formatTimestamp(updatedTime)}
            variant="minimal"
          />
        </GridLayout>
      </div>
    </FieldSection>
  );
};