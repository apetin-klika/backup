import React from 'react';
import {
  Toolbar,
  Typography,
  Box,
  TextField,
  InputAdornment,
  Tooltip,
  IconButton,
  Button,
  alpha,
} from '@mui/material';
import { Search as SearchIcon, Add as AddIcon, Delete as DeleteIcon, FileDownload as ExportIcon } from '@mui/icons-material';
import { SearchableSelect } from '../SearchableSelect';
import type { DataTableToolbarProps } from './types';

export const DataTableToolbar: React.FC<DataTableToolbarProps> = ({
  searchPlaceholder,
  addButtonLabel,
  deleteSelectedLabel,
  selectedLabel,
  searchTerm,
  onSearchChange,
  numSelected = 0,
  onDeleteSelected,
  onAdd,
  filters = [],
  actions = [],
  showAddButton = true,
  showDeleteButton = true,
  showSearch = true,
  searchBarSx = {},
  onExportSelected,
  exportSelectedLabel,
  ref,
}) => {
  const filterContent = filters.map((filter) => {
    const selectedOption = filter.options.find(opt => opt.id === filter.value) || null;
    
    return (
      <SearchableSelect
        key={filter.id}
        options={filter.options.map(opt => ({ id: opt.id, label: opt.title }))}
        value={selectedOption ? { id: selectedOption.id, label: selectedOption.title } : null}
        onChange={(newValue) => filter.onChange(newValue?.id || '')}
        label={filter.label}
        placeholder={filter.placeholder}
        variant="compact"
        sx={{ 
          minWidth: 280, 
          flex: { xs: 1, sm: 0 },
        }}
        fullWidth={false}
      />
    );
  });

  // Check if there's any content to show
  const hasContent = numSelected > 0 || showSearch || showAddButton || filters.length > 0 || actions.length > 0;

  // Don't render the toolbar at all if there's no content
  if (!hasContent) {
    return null;
  }

  return (
    <Toolbar
      ref={ref}
      sx={{
        pl: { sm: 2 },
        pt: 2,
        pr: 2,
        pb: 2,
        ...(numSelected > 0 && {
          bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity),
        }),
      }}
    >
      {numSelected > 0 ? (
        <Typography sx={{ flex: '1 1 100%' }} color="inherit" variant="subtitle1" component="div">
          {numSelected} {selectedLabel}
        </Typography>
      ) : (
        <>
          {/* Desktop layout: All on one line */}
          <Box
            sx={{
              flex: '1 1 100%',
              display: { xs: 'none', sm: 'flex' },
              alignItems: 'center',
              gap: 1,
            }}
          >
            {showSearch && (
              <TextField
                size="small"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ minWidth: 200, ...searchBarSx }}
              />
            )}

            {/* Render filters for desktop */}
            {filterContent}
          </Box>

          {/* Mobile layout: Search + Add on first line, Filters on second line */}
          <Box sx={{ flex: '1 1 100%', display: { xs: 'block', sm: 'none' } }}>
            {/* First row: Search + Add */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                mb: filters.length > 0 || actions.length > 0 ? 1 : 0,
              }}
            >
              {showSearch && (
                <TextField
                  size="small"
                  placeholder={searchPlaceholder}
                  value={searchTerm}
                  onChange={(e) => onSearchChange(e.target.value)}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon />
                        </InputAdornment>
                      ),
                    },
                  }}
                  sx={{ flex: 1, minWidth: 0 }}
                />
              )}

              {/* Custom actions for mobile */}
              {actions.map((action) => (
                <Tooltip key={action.id} title={action.tooltip || action.label}>
                  <span>
                    <Button
                      onClick={action.onClick}
                      color={action.color || 'primary'}
                      variant={action.variant || 'outlined'}
                      size="small"
                      startIcon={action.icon}
                      disabled={action.disabled}
                      loading={action.loading}
                      sx={{
                        '& .MuiButton-startIcon': {
                          marginRight: action.label ? undefined : 0,
                        },
                      }}
                    >
                      {action.label}
                    </Button>
                  </span>
                </Tooltip>
              ))}

              {showAddButton && (
                <Tooltip title={addButtonLabel}>
                  <IconButton
                    onClick={onAdd}
                    size="small"
                    sx={{
                      color: 'action.disabled',
                      flexShrink: 0,
                      '&:hover': {
                        backgroundColor: 'text.secondary',
                        color: 'white',
                      },
                    }}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            {/* Second row: Filters for Mobile */}
            {filters.length > 0 && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>{filterContent}</Box>}
          </Box>
        </>
      )}

      {/* Action buttons for desktop (right-aligned) */}
      {numSelected === 0 && (
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0, flexShrink: 0, ml: 2 }}>
          {/* Custom actions */}
          {actions.map((action) => (
            <Tooltip key={action.id} title={action.tooltip || action.label}>
              <span>
                <Button
                  onClick={action.onClick}
                  color={action.color || 'primary'}
                  variant={action.variant || 'outlined'}
                  size="small"
                  startIcon={action.icon}
                  disabled={action.disabled}
                  loading={action.loading}
                  sx={{
                    '& .MuiButton-startIcon': {
                      marginRight: action.label ? undefined : 0,
                    },
                  }}
                >
                  {action.label}
                </Button>
              </span>
            </Tooltip>
          ))}

          {/* Add button */}
          {showAddButton && (
            <Tooltip title={addButtonLabel}>
              <IconButton
                onClick={onAdd}
                size="small"
                sx={{
                  color: 'action.disabled',
                  flexShrink: 0,
                  '&:hover': {
                    backgroundColor: 'text.secondary',
                    color: 'white',
                  },
                }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}

      {/* Delete button for selected items */}
      {numSelected > 0 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0 }}>
          {/* Custom actions for selected items */}
          {actions.map((action) => (
            <Tooltip key={action.id} title={action.tooltip || action.label}>
              <span>
                {action.label ? (
                  <Button
                    onClick={action.onClick}
                    color={action.color || 'primary'}
                    variant={action.variant || 'outlined'}
                    size="small"
                    startIcon={action.icon}
                    disabled={action.disabled}
                    loading={action.loading}
                  >
                    {action.label}
                  </Button>
                ) : (
                  <IconButton
                    onClick={action.onClick}
                    color={action.color || 'primary'}
                    disabled={action.disabled}
                  >
                    {action.icon}
                  </IconButton>
                )}
              </span>
            </Tooltip>
          ))}

          {/* Export button */}
          {onExportSelected && (
            <Tooltip title={exportSelectedLabel || 'Export'}>
              <IconButton onClick={onExportSelected} color="primary">
                <ExportIcon />
              </IconButton>
            </Tooltip>
          )}

          {/* Delete button */}
          {showDeleteButton && (
            <Tooltip title={deleteSelectedLabel}>
              <IconButton onClick={onDeleteSelected} color="error">
                <DeleteIcon />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}
    </Toolbar>
  );
};
