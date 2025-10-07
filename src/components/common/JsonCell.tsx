import React, { useState } from 'react';
import { Box, IconButton, Typography } from '@mui/material';
import { ExpandMore as ExpandMoreIcon, ExpandLess as ExpandLessIcon } from '@mui/icons-material';

interface JsonCellProps {
  /** The value to display - can be any type */
  value: string | number | boolean | object | null | undefined;
  /** Maximum width for the cell in collapsed state (default: '100%') */
  maxWidth?: string | number;
}

/**
 * A reusable component for displaying values in table cells with JSON expand/collapse support.
 * 
 * **Usage:**
 * ```tsx
 * // With object
 * <JsonCell value={{ foo: 'bar', nested: { key: 'value' } }} />
 * 
 * // With JSON string
 * <JsonCell value='{"foo": "bar"}' />
 * 
 * // With primitive values
 * <JsonCell value="hello" />
 * <JsonCell value={123} />
 * <JsonCell value={true} />
 * 
 * // With custom max width
 * <JsonCell value={jsonData} maxWidth={400} />
 * ```
 * 
 * **Behavior:**
 * - JSON objects/arrays: Shows with expand/collapse functionality
 * - Primitive values: Shows as plain text
 * - Null/undefined: Shows as "—"
 */
export const JsonCell: React.FC<JsonCellProps> = ({ value, maxWidth = '100%' }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Handle null/undefined values
  if (value === null || value === undefined) {
    return <Typography variant="body2">—</Typography>;
  }

  // Determine if this is a JSON object/array that should have expand/collapse
  let isJsonObject = false;
  let jsonString: string = '';

  if (typeof value === 'object') {
    // It's already an object - convert to JSON string
    jsonString = JSON.stringify(value);
    isJsonObject = true;
  } else if (typeof value === 'string') {
    // Try to parse the string as JSON
    try {
      const parsed = JSON.parse(value);
      // Only treat as JSON if the parsed result is an object or array
      if (typeof parsed === 'object' && parsed !== null) {
        jsonString = value;
        isJsonObject = true;
      }
    } catch {
      // Not valid JSON, will show as plain string
    }
  }

  // If it's not a JSON object/array, just show as plain text
  if (!isJsonObject) {
    return <Typography variant="body2">{String(value)}</Typography>;
  }

  // Format JSON for expanded view
  const formatJson = (str: string): string => {
    try {
      const parsed = JSON.parse(str);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return str;
    }
  };

  // Create one-liner (remove all newlines and extra spaces)
  const createOneLiner = (str: string): string => {
    try {
      const parsed = JSON.parse(str);
      return JSON.stringify(parsed);
    } catch {
      return str.replace(/\s+/g, ' ').trim();
    }
  };

  const oneLiner = createOneLiner(jsonString);
  const formatted = formatJson(jsonString);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  if (isExpanded) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5,
          py: 1,
          maxWidth: '100%',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Typography
            variant="body2"
            component="pre"
            sx={{
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              margin: 0,
              userSelect: 'text',
              cursor: 'text',
              backgroundColor: (theme) => theme.palette.action.hover,
              padding: 1,
              borderRadius: 1,
              flex: 1,
              overflow: 'auto',
              maxHeight: '400px',
            }}
          >
            {formatted}
          </Typography>
          <IconButton
            size="small"
            onClick={handleToggle}
            sx={{ ml: 1, flexShrink: 0 }}
            aria-label="Collapse JSON"
          >
            <ExpandLessIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        cursor: 'pointer',
        '&:hover': {
          backgroundColor: (theme) => theme.palette.action.hover,
        },
        borderRadius: 0.5,
        maxWidth: maxWidth,
      }}
      onClick={handleToggle}
    >
      <Typography
        variant="body2"
        sx={{
          fontSize: '0.875rem',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          flex: 1,
        }}
      >
        {oneLiner}
      </Typography>
      <IconButton
        size="small"
        sx={{ flexShrink: 0, padding: 0.25 }}
        aria-label="Expand JSON"
      >
        <ExpandMoreIcon fontSize="small" />
      </IconButton>
    </Box>
  );
};
