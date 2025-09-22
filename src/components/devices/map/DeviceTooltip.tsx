export const DeviceTooltip: React.FC<{ name: string }> = ({ name }) => {
  return (
    <b>
      <div style={{ whiteSpace: 'nowrap', textAlign: 'center', fontSize: '15px', top: '3px' }}>
        <span
          style={{
            border: '2px solid #000',
            borderRadius: '10px',
            color: '#000',
            backgroundColor: '#fff',
            paddingLeft: '5px',
            paddingRight: '5px',
            paddingTop: '0px',
            paddingBottom: '1px',
          }}
        >
          {name}
        </span>
      </div>
    </b>
  );
};
