import React, { useCallback, useMemo } from 'react';
import { Box, Typography, FormHelperText, IconButton, Tooltip } from '@mui/material';
import { UnfoldMore as ExpandIcon, UnfoldLess as CollapseIcon, FormatAlignLeft as FormatIcon } from '@mui/icons-material';
import { Controller } from 'react-hook-form';
import type { Control, FieldPath, FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import CodeMirror, { EditorView } from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { foldable, unfoldAll, foldEffect } from '@codemirror/language';
import { syntaxTree } from '@codemirror/language';
import { EditorState } from '@codemirror/state';

// Create CodeMirror phrases extension for i18n
const createPhrasesExtension = (t: (key: string) => string) => {
  return EditorState.phrases.of({
    'Find': t('jsonEditor.find'),
    'Replace': t('jsonEditor.replace'),
    'next': t('jsonEditor.next'),
    'previous': t('jsonEditor.previous'),
    'all': t('jsonEditor.all'),
    'match case': t('jsonEditor.matchCase'),
    'regexp': t('jsonEditor.regexp'),
    'by word': t('jsonEditor.byWord'),
    'replace': t('jsonEditor.replaceBtn'),
    'replace all': t('jsonEditor.replaceAll'),
    'close': t('jsonEditor.closeSearchPanel'),
  });
};

// Shared editor styling
const editorContainerStyles = ({ isInvalid, isReadonly }: { isInvalid: boolean; isReadonly?: boolean }) => ({
  border: '1px solid',
  borderColor: isInvalid ? 'error.main' : isReadonly ? 'grey.300' : 'rgba(0, 0, 0, 0.23)',
  borderRadius: 1,
  overflow: 'hidden',
  width: '100%',
  maxWidth: '100%',
  backgroundColor: isReadonly ? 'grey.100' : undefined,
  '&:hover': {
    borderColor: isInvalid ? 'error.main' : isReadonly ? 'grey.300' : 'rgba(0, 0, 0, 0.87)',
  },
  '&:focus-within': {
    borderColor: isInvalid ? 'error.main' : isReadonly ? 'grey.300' : 'primary.main',
    borderWidth: isReadonly ? '1px' : '2px',
    margin: isReadonly ? '0' : '-1px',
  },
  // Override CodeMirror internal widths for mobile responsiveness
  '& .cm-editor': {
    width: '100%',
    maxWidth: '100%',
    backgroundColor: isReadonly ? 'transparent' : undefined,
  },
  '& .cm-scroller': {
    overflow: 'auto',
  },
  // Style CodeMirror gutters for readonly mode
  '& .cm-gutters': {
    backgroundColor: isReadonly ? '#e8e8e8' : undefined,
    borderRight: isReadonly ? '1px solid #d0d0d0' : undefined,
  },
});

const editorStyle = {
  fontSize: '13px',
  fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
  width: '100%',
  maxWidth: '100%',
};

// Hook for fold/unfold functionality
const useFoldControls = (editorViewRef: React.RefObject<EditorView | null>) => {
  const handleFoldAll = useCallback(() => {
    const view = editorViewRef.current;
    if (!view) return;

    const foldRanges: Array<{ from: number; to: number; depth: number }> = [];
    const tree = syntaxTree(view.state);
    
    tree.iterate({
      enter: (node) => {
        const range = foldable(view.state, node.from, node.to);
        if (range) {
          let depth = 0;
          let parent = node.node.parent;
          while (parent) {
            depth++;
            parent = parent.parent;
          }
          foldRanges.push({ from: range.from, to: range.to, depth });
        }
      },
    });

    foldRanges.sort((a, b) => b.depth - a.depth);
    const effects = foldRanges.map((range) => foldEffect.of({ from: range.from, to: range.to }));
    if (effects.length > 0) {
      view.dispatch({ effects });
    }
  }, [editorViewRef]);

  const handleUnfoldAll = useCallback(() => {
    if (editorViewRef.current) {
      unfoldAll(editorViewRef.current);
    }
  }, [editorViewRef]);

  return { handleFoldAll, handleUnfoldAll };
};

// Toolbar component shared between editor and viewer
interface JsonEditorToolbarProps {
  label?: string;
  required?: boolean;
  isInvalid?: boolean;
  disabled?: boolean;
  showFormat?: boolean;
  onFormat?: () => void;
  onFoldAll: () => void;
  onUnfoldAll: () => void;
  translations: {
    formatJson: string;
    foldAll: string;
    unfoldAll: string;
  };
}

const JsonEditorToolbar: React.FC<JsonEditorToolbarProps> = ({
  label,
  required,
  isInvalid,
  disabled,
  showFormat = true,
  onFormat,
  onFoldAll,
  onUnfoldAll,
  translations,
}) => (
  <Box 
    sx={{ 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center',
      mb: 0.5,
    }}
  >
    {label && (
      <Typography 
        variant="body2" 
        color={isInvalid ? 'error.main' : 'text.secondary'}
        sx={{ fontWeight: 500 }}
      >
        {label}
        {required && <span style={{ color: '#d32f2f', marginLeft: 2 }}>*</span>}
      </Typography>
    )}
    <Box sx={{ display: 'flex', gap: 0.5 }}>
      {showFormat && onFormat && (
        <Tooltip title={translations.formatJson}>
          <IconButton size="small" onClick={onFormat} disabled={disabled}>
            <FormatIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
      <Tooltip title={translations.foldAll}>
        <IconButton size="small" onClick={onFoldAll} disabled={disabled}>
          <CollapseIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title={translations.unfoldAll}>
        <IconButton size="small" onClick={onUnfoldAll} disabled={disabled}>
          <ExpandIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  </Box>
);

// Standalone JSON viewer component (readonly)
interface JsonViewerProps {
  value: string;
  label?: string;
  minHeight?: string;
  maxHeight?: string;
}

export const JsonViewer: React.FC<JsonViewerProps> = ({
  value,
  label,
  minHeight = '200px',
  maxHeight = '400px',
}) => {
  const { t } = useTranslation();
  const editorViewRef = React.useRef<EditorView | null>(null);
  const { handleFoldAll, handleUnfoldAll } = useFoldControls(editorViewRef);

  const translations = useMemo(() => ({
    formatJson: t('jsonEditor.formatJson'),
    foldAll: t('jsonEditor.foldAll'),
    unfoldAll: t('jsonEditor.unfoldAll'),
  }), [t]);

  const phrasesExtension = useMemo(() => createPhrasesExtension(t), [t]);

  return (
    <Box sx={{ position: 'relative', width: '100%', maxWidth: '100%', overflow: 'hidden' }}>
      <JsonEditorToolbar
        label={label}
        showFormat={false}
        onFoldAll={handleFoldAll}
        onUnfoldAll={handleUnfoldAll}
        translations={translations}
      />
      <Box sx={editorContainerStyles({ isInvalid: false, isReadonly: true })}>
        <CodeMirror
          value={value}
          readOnly
          editable={false}
          extensions={[json(), EditorView.editable.of(false), phrasesExtension]}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: false,
            highlightSelectionMatches: true,
            bracketMatching: true,
            closeBrackets: false,
            autocompletion: false,
            indentOnInput: false,
          }}
          onCreateEditor={(view) => {
            editorViewRef.current = view;
          }}
          style={editorStyle}
          minHeight={minHeight}
          maxHeight={maxHeight}
          theme="light"
        />
      </Box>
    </Box>
  );
};

interface FormJsonEditorProps<T extends FieldValues> {
  name: FieldPath<T>;
  control: Control<T>;
  label?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  minHeight?: string;
  maxHeight?: string;
}

export const FormJsonEditor = <T extends FieldValues>({
  name,
  control,
  label,
  helperText,
  required,
  disabled,
  placeholder = '{\n  \n}',
  minHeight = '200px',
  maxHeight = '400px',
}: FormJsonEditorProps<T>) => {
  const { t } = useTranslation();
  const editorViewRef = React.useRef<EditorView | null>(null);
  const { handleFoldAll, handleUnfoldAll } = useFoldControls(editorViewRef);

  const translations = useMemo(() => ({
    formatJson: t('jsonEditor.formatJson'),
    foldAll: t('jsonEditor.foldAll'),
    unfoldAll: t('jsonEditor.unfoldAll'),
  }), [t]);

  const phrasesExtension = useMemo(() => createPhrasesExtension(t), [t]);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const handleFormat = () => {
          try {
            const parsed = JSON.parse(field.value || '{}');
            field.onChange(JSON.stringify(parsed, null, 2));
          } catch {
            // Invalid JSON, ignore formatting
          }
        };

        return (
          <Box sx={{ position: 'relative', width: '100%', maxWidth: '100%', overflow: 'hidden' }}>
            <JsonEditorToolbar
              label={label}
              required={required}
              isInvalid={fieldState.invalid}
              disabled={disabled}
              showFormat={true}
              onFormat={handleFormat}
              onFoldAll={handleFoldAll}
              onUnfoldAll={handleUnfoldAll}
              translations={translations}
            />

            <Box sx={editorContainerStyles({ isInvalid: fieldState.invalid, isReadonly: disabled })}>
              <CodeMirror
                value={field.value || ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder={placeholder}
                readOnly={disabled}
                extensions={[json(), phrasesExtension]}
                basicSetup={{
                  lineNumbers: true,
                  foldGutter: true,
                  highlightActiveLine: true,
                  highlightSelectionMatches: true,
                  bracketMatching: true,
                  closeBrackets: true,
                  autocompletion: false,
                  indentOnInput: true,
                }}
                onCreateEditor={(view) => {
                  editorViewRef.current = view;
                }}
                style={editorStyle}
                minHeight={minHeight}
                maxHeight={maxHeight}
                theme="light"
              />
            </Box>

            {(helperText || fieldState.error) && (
              <FormHelperText 
                error={fieldState.invalid}
                sx={{ mx: 1.75, mt: 0.5 }}
              >
                {fieldState.error?.message || helperText}
              </FormHelperText>
            )}
          </Box>
        );
      }}
    />
  );
};
