import React from 'react';
import {
  Toolbar,
  Typography,
  Box,
  TextField,
  InputAdornment,
  Tooltip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  alpha,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import type { DataTableToolbarProps } from './types';

export const DataTableToolbar: React.FC<DataTableToolbarProps> = ({
  searchPlaceholder,
  addButtonLabel,
  deleteSelectedLabel,
  selectedLabel,
  searchTerm,
  onSearchChange,
  numSelected,
  onDeleteSelected,
  onAdd,
  filters = [],
  actions = [],
  showAddButton = true,
}) => {

  return (
    <Toolbar
      sx={{
        pl: { sm: 2 },
        pt: 2,
        pr: 2,
        pb: 2,
        ...(numSelected > 0 && {
          bgcolor: (theme) =>
            alpha(theme.palette.primary.main, theme.palette.action.activatedOpacity),
        }),
      }}
    >
      {numSelected > 0 ? (
        <Typography
          sx={{ flex: '1 1 100%' }}
          color="inherit"
          variant="subtitle1"
          component="div"
        >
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
              gap: 1
            }}
          >
            <TextField
              size="small"
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 200 }}
            />
            
            {/* Render filters for desktop */}
            {filters.map((filter) => (
              <FormControl key={filter.id} size="small" sx={{ minWidth: 180 }}>
                <InputLabel>{filter.label}</InputLabel>
                <Select
                  value={filter.value}
                  label={filter.label}
                  onChange={(e) => filter.onChange(e.target.value)}
                >
                  <MenuItem value="">
                    <em>{filter.placeholder}</em>
                  </MenuItem>
                  {filter.options.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.title}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            ))}
          </Box>

          {/* Mobile layout: Search + Add on first line, Filters on second line */}
          <Box sx={{ flex: '1 1 100%', display: { xs: 'block', sm: 'none' } }}>
            {/* First row: Search + Add */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: filters.length > 0 ? 1 : 0 }}>
              <TextField
                size="small"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => onSearchChange(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
                sx={{ flex: 1, minWidth: 0 }}
              />
              
              {showAddButton && (
                <Tooltip title={addButtonLabel}>
                  <IconButton
                    onClick={onAdd}
                    size="small"
                    sx={{
                      color: 'action.disabled',
                      flexShrink: 0,
                      '&:hover': {
                        backgroundColor: 'primary.light',
                        color: 'white',
                      },
                    }}
                  >
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
            
            {/* Second row: Filters */}
            {filters.length > 0 && (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {filters.map((filter) => (
                  <FormControl key={filter.id} size="small" sx={{ minWidth: 150, flex: 1 }}>
                    <InputLabel>{filter.label}</InputLabel>
                    <Select
                      value={filter.value}
                      label={filter.label}
                      onChange={(e) => filter.onChange(e.target.value)}
                    >
                      <MenuItem value="">
                        <em>{filter.placeholder}</em>
                      </MenuItem>
                      {filter.options.map((option) => (
                        <MenuItem key={option.id} value={option.id}>
                          {option.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                ))}
              </Box>
            )}
          </Box>
        </>
      )}

      {/* Action buttons for desktop (right-aligned) */}
      {numSelected === 0 && (
        <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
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
                    backgroundColor: 'primary.light',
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
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title={deleteSelectedLabel}>
            <IconButton onClick={onDeleteSelected} color="error">
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>
      )}
    </Toolbar>
  );
};