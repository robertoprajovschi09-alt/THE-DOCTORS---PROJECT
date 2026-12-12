import { Navigate } from 'react-router'

// Previously printed welcome links are not valid on-site activation codes.
export default function Quest() {
  return <Navigate to="/adventures" replace />
}
