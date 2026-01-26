interface DeviceTooltipProps {
  name: string;
  children?: React.ReactNode;
}

export const DeviceTooltip: React.FC<DeviceTooltipProps> = ({ name, children }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
        textAlign: 'center',
        fontSize: '15px',
        lineHeight: '1.2',
        border: '2px solid #000',
        borderRadius: '10px',
        color: '#000',
        backgroundColor: '#fff',
        padding: '0px 5px 1px',
      }}
    >
      {children}
      <b>{name}</b>
    </div>
  );
};
