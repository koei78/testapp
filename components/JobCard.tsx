import Link from 'next/link'

export function JobCard({ job, distanceKm }: { job: any; distanceKm?: number }) {
  return (
    <Link href={`/jobs/${job.id}`} className="card overflow-hidden hover:shadow-md transition-shadow">
      {job.photo_url ? (
        <img src={job.photo_url} alt={job.title} className="w-full h-40 object-cover" />
      ) : (
        <div className="w-full h-40 bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400">No Image</div>
      )}
      <div className="p-3 space-y-1">
        <div className="font-semibold truncate">{job.title}</div>
        <div className="text-sm text-gray-500">{job.location}</div>
        <div className="text-sm text-gray-500">{new Date(job.created_at).toLocaleDateString()}</div>
        <div className="font-bold">{job.price.toLocaleString()} 円</div>
        {distanceKm !== undefined && Number.isFinite(distanceKm) && (
          <div className="text-xs text-gray-500">約 {distanceKm.toFixed(1)} km</div>
        )}
      </div>
    </Link>
  )
}
