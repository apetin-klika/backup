import { type MouseEvent } from 'react';

// Utility function to determine if a link should be opened in a new tab based on the mouse event

export const openLinkInNewTab = (event: MouseEvent) => {
  return (
    event.ctrlKey ||
    event.shiftKey ||
    event.metaKey || // apple
    (event.button && event.button == 1)
  ); // middle click, >IE9 + everyone else
};
