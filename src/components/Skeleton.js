export default function Skeleton({label="Loading page"}) {
  return <div role="status" aria-label={label} className="vm-skeleton">
    <div/><div/><div/>
  </div>;
}
