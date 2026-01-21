import L from 'leaflet';
import React from 'react';
import { useMap } from 'react-leaflet';

interface Props {
  position: L.ControlPosition;
  children?: React.ReactNode;
  container?: React.HTMLAttributes<HTMLDivElement>;
  prepend?: boolean;
}

const POSITION_CLASSES = {
  bottomleft: 'leaflet-bottom leaflet-left',
  bottomright: 'leaflet-bottom leaflet-right',
  topleft: 'leaflet-top leaflet-left',
  topright: 'leaflet-top leaflet-right',
};

const Control = (props: Props) => {
  const [portalRoot, setPortalRoot] = React.useState<HTMLDivElement>(document.createElement('div'));
  const positionClass = (props.position && POSITION_CLASSES[props.position]) || POSITION_CLASSES.topright;
  const controlContainerRef = React.useRef<HTMLDivElement | null>(null);
  const map = useMap();

  React.useEffect(() => {
    if (controlContainerRef.current !== null) {
      L.DomEvent.disableClickPropagation(controlContainerRef.current);
      L.DomEvent.disableScrollPropagation(controlContainerRef.current);
    }
  }, [controlContainerRef]);

  React.useEffect(() => {
    const mapContainer = map.getContainer();
    const targetDiv = mapContainer.getElementsByClassName(positionClass);
    setPortalRoot(targetDiv[0] as HTMLDivElement);
  }, [positionClass]);

  React.useEffect(() => {
    if (portalRoot !== null) {
      if (props.prepend !== undefined && props.prepend === true) {
        portalRoot.prepend(controlContainerRef.current as HTMLDivElement);
      } else {
        portalRoot.append(controlContainerRef.current as HTMLDivElement);
      }
    }
  }, [portalRoot, props.prepend, controlContainerRef]);

  const className = (props.container?.className?.concat(' ') || '') + 'leaflet-control';

  return (
    <div {...props.container} ref={controlContainerRef} className={className}>
      {props.children}
    </div>
  );
};

export default Control;
