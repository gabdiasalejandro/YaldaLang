// A self-contained night skyline that also renders on the first offline visit.
export function City() {
  return (
    <div className="city" aria-hidden="true">
      <i className="moon" />
      <div className="distant" />
      <div className="streets">
        {[28, 43, 36, 72, 52, 92, 64, 118, 88, 132, 80].map((height, i) => (
          <i key={i} style={{ height }} className={"tower tower-" + i}>
            <b />
          </i>
        ))}
      </div>
      <i className="mast" />
      <i className="cable" />
      <i className="cable second" />
    </div>
  );
}
