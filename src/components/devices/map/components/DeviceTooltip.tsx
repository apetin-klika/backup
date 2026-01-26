interface DeviceTooltipProps {
  name: string;
  isSelected?: boolean;
  children?: React.ReactNode;
}

export const DeviceTooltip: React.FC<DeviceTooltipProps> = ({ name, isSelected, children }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        whiteSpace: 'nowrap',
        textAlign: 'center',
        fontSize: '15px',
        lineHeight: '1.2',
        border: isSelected ? '2px solid #03315a' : '2px solid #000',
        borderRadius: '10px',
        color: isSelected ? '#fff' : '#000',
        backgroundColor: isSelected ? '#4c86bb' : '#fff',
        padding: '0px 5px 1px',
        boxShadow: isSelected ? '0 2px 8px rgba(76, 134, 187, 0.5)' : 'none',
      }}
    >
      {children}
      <b>{name}</b>
    </div>
  );
};
