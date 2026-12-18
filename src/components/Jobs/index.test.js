import {BrowserRouter} from 'react-router-dom'
import {render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Cookies from 'js-cookie'

import Jobs from './index'

const mockJobsResponse = {
  jobs: [
    {
      id: '1',
      title: 'React Developer',
      rating: 4.2,
      company_logo_url: 'https://assets.ccbp.in/frontend/react-js/logo-img.png',
      location: 'Hyderabad',
      job_description: 'Build UIs in Hyderabad.',
      employment_type: 'Full Time',
      package_per_annum: '15 LPA',
    },
    {
      id: '2',
      title: 'Backend Engineer',
      rating: 4.5,
      company_logo_url: 'https://assets.ccbp.in/frontend/react-js/logo-img.png',
      location: 'Bangalore',
      job_description: 'Build APIs in Bangalore.',
      employment_type: 'Full Time',
      package_per_annum: '25 LPA',
    },
    {
      id: '3',
      title: 'Data Analyst',
      rating: 4.0,
      company_logo_url: 'https://assets.ccbp.in/frontend/react-js/logo-img.png',
      location: 'Chennai',
      job_description: 'Analyze data in Chennai.',
      employment_type: 'Part Time',
      package_per_annum: '12 LPA',
    },
    {
      id: '4',
      title: 'DevOps Engineer',
      rating: 4.3,
      company_logo_url: 'https://assets.ccbp.in/frontend/react-js/logo-img.png',
      location: 'Delhi',
      job_description: 'Manage infra in Delhi.',
      employment_type: 'Full Time',
      package_per_annum: '30 LPA',
    },
    {
      id: '5',
      title: 'Product Designer',
      rating: 4.1,
      company_logo_url: 'https://assets.ccbp.in/frontend/react-js/logo-img.png',
      location: 'Mumbai',
      job_description: 'Design products in Mumbai.',
      employment_type: 'Freelance',
      package_per_annum: '18 LPA',
    },
  ],
}

const mockProfileResponse = {
  profile_details: {
    name: 'Rahul Attuluri',
    profile_image_url:
      'https://assets.ccbp.in/frontend/react-js/male-avatar-img.png',
    short_bio: 'Lead Software Developer',
  },
}

const renderJobsRoute = () =>
  render(
    <BrowserRouter>
      <Jobs />
    </BrowserRouter>,
  )

describe('Jobs Route Location Filter Enhancement', () => {
  beforeEach(() => {
    Cookies.set('jwt_token', 'test_token')
    jest.spyOn(window, 'fetch').mockImplementation(url => {
      if (url.startsWith('https://apis.ccbp.in/profile')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockProfileResponse),
        })
      }

      if (url.startsWith('https://apis.ccbp.in/jobs')) {
        const parsedUrl = new URL(url)
        const employmentType = parsedUrl.searchParams.get('employment_type')
        const minimumPackage = parsedUrl.searchParams.get('minimum_package')
        const search = parsedUrl.searchParams.get('search')

        let filtered = [...mockJobsResponse.jobs]

        if (employmentType) {
          const types = employmentType.split(',')
          const typeMap = {
            FULLTIME: 'Full Time',
            PARTTIME: 'Part Time',
            FREELANCE: 'Freelance',
            INTERNSHIP: 'Internship',
          }
          const labels = types.map(t => typeMap[t])
          filtered = filtered.filter(job =>
            labels.includes(job.employment_type),
          )
        }

        if (minimumPackage) {
          const minLpa = parseInt(minimumPackage, 10) / 100000
          filtered = filtered.filter(
            job => parseInt(job.package_per_annum, 10) >= minLpa,
          )
        }

        if (search) {
          filtered = filtered.filter(job =>
            job.title.toLowerCase().includes(search.toLowerCase()),
          )
        }

        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({jobs: filtered}),
        })
      }

      return Promise.reject(new Error(`Unexpected URL: ${url}`))
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
    Cookies.remove('jwt_token')
  })

  test('renders all five location checkboxes below Salary Range', async () => {
    renderJobsRoute()

    await waitFor(() => {
      expect(screen.getByText('React Developer')).toBeInTheDocument()
    })

    const locationLabels = [
      'Hyderabad',
      'Bangalore',
      'Chennai',
      'Delhi',
      'Mumbai',
    ]

    locationLabels.forEach(label => {
      const checkbox = screen.getByRole('checkbox', {name: label})
      expect(checkbox).toBeInTheDocument()
      expect(checkbox).not.toBeChecked()
    })

    const salaryHeading = screen.getByText('Salary Range')
    const locationsHeading = screen.getByText('Locations')
    expect(salaryHeading.compareDocumentPosition(locationsHeading)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  test('filters jobs when single or multiple location checkboxes are checked', async () => {
    renderJobsRoute()

    await waitFor(() => {
      expect(screen.getByText('React Developer')).toBeInTheDocument()
    })

    const hyderabadCheckbox = screen.getByRole('checkbox', {name: 'Hyderabad'})
    const bangaloreCheckbox = screen.getByRole('checkbox', {name: 'Bangalore'})

    userEvent.click(hyderabadCheckbox)
    expect(hyderabadCheckbox).toBeChecked()
    expect(screen.getByText('React Developer')).toBeInTheDocument()
    expect(screen.queryByText('Backend Engineer')).not.toBeInTheDocument()
    expect(screen.queryByText('Data Analyst')).not.toBeInTheDocument()

    userEvent.click(bangaloreCheckbox)
    expect(bangaloreCheckbox).toBeChecked()
    expect(screen.getByText('React Developer')).toBeInTheDocument()
    expect(screen.getByText('Backend Engineer')).toBeInTheDocument()
    expect(screen.queryByText('Data Analyst')).not.toBeInTheDocument()

    userEvent.click(hyderabadCheckbox)
    expect(hyderabadCheckbox).not.toBeChecked()
    expect(screen.queryByText('React Developer')).not.toBeInTheDocument()
    expect(screen.getByText('Backend Engineer')).toBeInTheDocument()

    userEvent.click(bangaloreCheckbox)
    expect(screen.getByText('React Developer')).toBeInTheDocument()
    expect(screen.getByText('Backend Engineer')).toBeInTheDocument()
    expect(screen.getByText('Data Analyst')).toBeInTheDocument()
    expect(screen.getByText('DevOps Engineer')).toBeInTheDocument()
    expect(screen.getByText('Product Designer')).toBeInTheDocument()
  })

  test('maintains location filter alongside employment type and salary range filters', async () => {
    renderJobsRoute()

    await waitFor(() => {
      expect(screen.getByText('React Developer')).toBeInTheDocument()
    })

    userEvent.click(screen.getByRole('checkbox', {name: 'Hyderabad'}))
    userEvent.click(screen.getByRole('checkbox', {name: 'Bangalore'}))

    userEvent.click(screen.getByRole('checkbox', {name: 'Full Time'}))
    await waitFor(() => {
      expect(screen.getByText('React Developer')).toBeInTheDocument()
      expect(screen.getByText('Backend Engineer')).toBeInTheDocument()
    })
    expect(screen.queryByText('DevOps Engineer')).not.toBeInTheDocument()

    userEvent.click(screen.getByLabelText('20 LPA and above'))
    await waitFor(() => {
      expect(screen.queryByText('React Developer')).not.toBeInTheDocument()
    })
    expect(screen.getByText('Backend Engineer')).toBeInTheDocument()
  })

  test('shows No Jobs Found when no jobs match combined filters', async () => {
    renderJobsRoute()

    await waitFor(() => {
      expect(screen.getByText('React Developer')).toBeInTheDocument()
    })

    userEvent.click(screen.getByRole('checkbox', {name: 'Chennai'}))
    userEvent.click(screen.getByLabelText('30 LPA and above'))

    await waitFor(() => {
      expect(screen.getByText('No Jobs Found')).toBeInTheDocument()
    })
  })
})
