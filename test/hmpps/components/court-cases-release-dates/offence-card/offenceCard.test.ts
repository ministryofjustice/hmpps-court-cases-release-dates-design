import nunjucks from 'nunjucks'
import * as cheerio from 'cheerio'
import { OffenceCardConfig } from '../../../../../src/hmpps/@types'
import {
  consecutiveToDetailsToDescription,
  formatCountNumber,
  formatLengths,
  formatMergedFromCase,
  groupAndSortPeriodLengths,
  isMonetaryValueOffence,
  sentenceStatusTagText,
} from '../../../../../src/hmpps/utils/utils'

const njkEnv = nunjucks.configure([
  'node_modules/govuk-frontend/dist/',
  'node_modules/@ministryofjustice/frontend/',
  'src/',
  __dirname,
])
njkEnv.addFilter('formatLengths', formatLengths)
njkEnv.addFilter('consecutiveToDetailsToDescription', consecutiveToDetailsToDescription)
njkEnv.addFilter('formatMergedFromCase', formatMergedFromCase)
njkEnv.addFilter('formatCountNumber', formatCountNumber)
njkEnv.addFilter('groupAndSortPeriodLengths', groupAndSortPeriodLengths)
njkEnv.addFilter('sentenceStatusTagText', sentenceStatusTagText)
njkEnv.addFilter('isMonetaryValueOffence', isMonetaryValueOffence)

describe('Tests for offence card component', () => {
  it('can load offence code with correctly formatted fields', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      outcomeUpdated: true,
      countNumber: '1',
      convictionDate: '12 09 2024',
      isSentenced: true,
      periodLengths: [
        {
          description: 'Licence period',
          periodLengthType: 'LICENCE_PERIOD',
          years: '5',
          months: '6',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
        },
        {
          description: 'Custodial term',
          periodLengthType: 'CUSTODIAL_TERM',
          years: '1',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
        },
        {
          description: 'Sentence length',
          periodLengthType: 'SENTENCE_LENGTH',
          years: '1',
          months: '2',
          weeks: '3',
          days: '4',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
        },
      ],
      sentenceServeType: 'CONSECUTIVE',
      consecutiveTo: {
        countNumber: '3',
        offenceCode: 'OFF1',
        offenceDescription: 'Offence Description',
      },
      sentenceType: 'SDS (Standard Determinate Sentence)',
      sentenceDate: '2024-09-22',
      fineAmount: '17000',
      value: '1000',
      aggravatingFactors: ['Factor 1'],
      findingOfDomesticAbuse: true,
      detailsClasses: 'govuk-!-padding-4',
      actions: {
        items: [
          {
            text: 'Edit',
            href: '/edit',
            attributes: {
              'data-qa': 'edit-link',
            },
          },
          {
            text: 'Delete',
            href: '/delete',
          },
        ],
      },
      listItems: {
        classes: 'govuk-!-margin-top-4',
        items: [
          {
            html: '<a href="/update-outcome">Update outcome</a>',
          },
        ],
      },
      mergedFromCase: {
        caseReference: 'C123',
        courtCode: 'COURT1',
        mergedFromDate: '2025-06-05',
        warrantDate: '2025-03-05',
      },
      courtDetails: {
        COURT1: 'Court 1 description',
      },
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'Count 1',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        'Conviction date': '12 09 2024',
        Outcome: 'Imprisonment Updated',
        'Sentence length': '1 years 2 months 3 weeks 4 days',
        'Licence period': '5 years 6 months 0 weeks 0 days',
        'Custodial term': '1 years 0 months 0 weeks 0 days',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence date': '2024-09-22',
        'Fine amount': '£17000',
        'Aggravating factors': 'Factor 1',
        'Judicial findings': 'Finding of domestic abuse',
        'Consecutive or concurrent': 'Consecutive to count 3',
        'Merged from': 'C123 at Court 1 description',
      },
      actions: ['Edit', 'Delete'],
      listItems: ['Update outcome'],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('does not show aggravating factors when not provided', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '1',
      convictionDate: '12 09 2024',
      isSentenced: true,
      periodLengths: [
        {
          description: 'Sentence length',
          years: '1',
          months: '2',
          weeks: '3',
          days: '4',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
          periodLengthType: 'SENTENCE_LENGTH',
        },
      ],
      sentenceType: 'SDS (Standard Determinate Sentence)',
      actions: {
        items: [
          {
            text: 'Edit',
            href: '/edit',
          },
        ],
      },
    }

    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const offenceCard = extractOffenceCard(content)

    expect(offenceCard.offenceSummary).not.toHaveProperty('Aggravating factors')
  })

  it('does not show aggravating factors when an empty array is provided', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '1',
      convictionDate: '12 09 2024',
      isSentenced: true,
      periodLengths: [
        {
          description: 'Sentence length',
          years: '1',
          months: '2',
          weeks: '3',
          days: '4',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
          periodLengthType: 'SENTENCE_LENGTH',
        },
      ],
      sentenceType: 'SDS (Standard Determinate Sentence)',
      aggravatingFactors: [],
      actions: {
        items: [
          {
            text: 'Edit',
            href: '/edit',
          },
        ],
      },
    }

    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const offenceCard = extractOffenceCard(content)

    expect(offenceCard.offenceSummary).not.toHaveProperty('Aggravating factors')
  })

  it('can load offence code with correctly formatted fields where all optional ones do not show', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      hideOutcome: true,
      hideLicencePeriod: true,
      countNumber: '1',
      convictionDate: '12 09 2024',
      isSentenced: true,
      periodLengths: [
        {
          description: 'Sentence length',
          years: '1',
          months: '2',
          weeks: '3',
          days: '4',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
          periodLengthType: 'SENTENCE_LENGTH',
        },
      ],
      sentenceServeType: 'CONSECUTIVE',
      consecutiveTo: {
        countNumber: '3',
        offenceCode: 'OFF1',
        offenceDescription: 'Offence Description',
      },
      sentenceType: 'SDS (Standard Determinate Sentence)',
      detailsClasses: 'govuk-!-padding-4',
      actions: {
        items: [
          {
            text: 'Edit',
            href: '/edit',
          },
          {
            text: 'Delete',
            href: '/delete',
          },
        ],
      },
      listItems: {
        classes: 'govuk-!-margin-top-4',
        items: [
          {
            html: '<a href="/update-outcome">Update outcome</a>',
          },
        ],
      },
      courtDetails: {
        COURT1: 'Court 1 description',
      },
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'Count 1',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        'Conviction date': '12 09 2024',
        'Sentence length': '1 years 2 months 3 weeks 4 days',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Consecutive or concurrent': 'Consecutive to count 3',
      },
      actions: ['Edit', 'Delete'],
      listItems: ['Update outcome'],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('shows consecutive or current link when no sentence serve type and link provided', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '1',
      convictionDate: '12 09 2024',
      isSentenced: true,
      periodLengths: [
        {
          description: 'Sentence length',
          years: '1',
          months: '2',
          weeks: '3',
          days: '4',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
          periodLengthType: 'SENTENCE_LENGTH',
        },
      ],
      sentenceType: 'SDS (Standard Determinate Sentence)',
      sentenceDate: '2024-09-22',
      consecutiveConcurrentLink: {
        href: '/select-consecutive-concurrent',
        text: 'Select consecutive or current',
      },
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'Count 1',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        'Conviction date': '12 09 2024',
        Outcome: 'Imprisonment',
        'Sentence length': '1 years 2 months 3 weeks 4 days',
        'Sentence type': 'SDS (Standard Determinate Sentence)',
        'Sentence date': '2024-09-22',
        'Consecutive or concurrent': 'Select consecutive or current',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('shows error message when provided', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      outcomeUpdated: true,
      countNumber: '1',
      convictionDate: '12 09 2024',
      isSentenced: true,
      periodLengths: [
        {
          description: 'Sentence length',
          years: '1',
          months: '2',
          weeks: '3',
          days: '4',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
          periodLengthType: 'SENTENCE_LENGTH',
        },
        {
          description: 'Licence period',
          years: '5',
          months: '6',
          periodOrder: ['years', 'months', 'weeks', 'days'],
          legacyData: undefined,
          periodLengthType: 'LICENCE_PERIOD',
        },
      ],
      sentenceServeType: 'CONSECUTIVE',
      consecutiveTo: {
        countNumber: '3',
        offenceCode: 'OFF1',
        offenceDescription: 'Offence Description',
      },
      sentenceType: 'SDS (Standard Determinate Sentence)',
      fineAmount: '17000',
      detailsClasses: 'govuk-!-padding-4',
      actions: {
        items: [
          {
            text: 'Edit',
            href: '/edit',
          },
          {
            text: 'Delete',
            href: '/delete',
          },
        ],
      },
      listItems: {
        classes: 'govuk-!-margin-top-4',
        items: [
          {
            html: '<a href="/update-outcome">Update outcome</a>',
          },
        ],
      },
      mergedFromCase: {
        caseReference: 'C123',
        courtCode: 'COURT1',
        mergedFromDate: '2025-06-05',
        warrantDate: '2025-03-05',
      },
      courtDetails: {
        COURT1: 'Court 1 description',
      },
      errorMessage: {
        text: 'An offence error',
      },
      id: 'offenceId1',
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const $ = cheerio.load(content)
    const errorMessage = removeNewLinesTrim($('.govuk-error-message').text())
    expect(errorMessage).toStrictEqual(`Error: ${offenceCodeConfig.errorMessage?.text}`)
  })

  it('show offence date as not entered when no start or end date', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      outcome: 'Remand',
      isSentenced: false,
      id: 'offenceId1',
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': 'Not entered',
        Outcome: 'Remand',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('shows an Inactive tag when sentenceStatus is INACTIVE', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '1',
      isSentenced: true,
      sentenceStatus: 'INACTIVE',
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const $ = cheerio.load(content)
    const tagText = removeNewLinesTrim($('.offence-card-offence-details .govuk-tag').first().text())
    expect(tagText).toStrictEqual('Inactive')
  })

  it('does not show an Inactive tag when sentenceStatus is not provided', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '1',
      isSentenced: true,
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const $ = cheerio.load(content)
    expect($('.offence-card-offence-details .govuk-tag').length).toStrictEqual(0)
  })

  it('shows not enterred if count is -1', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '-1',
      isSentenced: true,
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'No count entered',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        Outcome: 'Imprisonment',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('show consecutive info not provided, when sentence is consec with no consecutive to selected', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '-1',
      isSentenced: true,
      sentenceServeType: 'CONSECUTIVE',
      consecutiveTo: undefined,
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'No count entered',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        Outcome: 'Imprisonment',
        'Consecutive or concurrent': 'Consecutive information not entered',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('show concurrent sentence', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '-1',
      isSentenced: true,
      sentenceServeType: 'CONCURRENT',
      consecutiveTo: undefined,
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'No count entered',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        Outcome: 'Imprisonment',
        'Consecutive or concurrent': 'Concurrent',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })
  it('show offence card with blank period length', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'OFFENCECODE',
      offenceName: 'An Offence Name',
      offenceStartDate: '27 06 2024',
      offenceEndDate: '27 08 2024',
      outcome: 'Imprisonment',
      countNumber: '-1',
      isSentenced: true,
      sentenceServeType: 'CONCURRENT',
      periodLengths: [
        {
          periodLengthType: 'SENTENCE_LENGTH',
          description: 'Sentence length',
          periodOrder: [],
        },
      ],
      consecutiveTo: undefined,
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardCount: 'No count entered',
      offenceCardHeader: 'OFFENCECODE An Offence Name',
      offenceSummary: {
        'Committed on': '27 06 2024 to 27 08 2024',
        Outcome: 'Imprisonment',
        'Consecutive or concurrent': 'Concurrent',
        'Sentence length': 'Not entered',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  it('only show value when offence code is monetary value offence', () => {
    const offenceCodeConfig: OffenceCardConfig = {
      offenceCode: 'TH68010',
      offenceName: 'Theft',
      value: '500',
      offenceStartDate: '27 06 2024',
      outcome: 'Remanded in custody',
      isSentenced: false,
    }
    const content = nunjucks.render('index.njk', { offenceCodeConfig })
    const expectedOffenceCard: ExpectedOffenceCard = {
      offenceCardHeader: 'TH68010 Theft',
      offenceSummary: {
        'Committed on': '27 06 2024',
        Outcome: 'Remanded in custody',
        Value: '£500',
      },
      actions: [],
      listItems: [],
    }
    expect(extractOffenceCard(content)).toStrictEqual(expectedOffenceCard)
  })

  interface ExpectedOffenceCard {
    offenceCardCount?: string
    offenceCardHeader: string
    offenceSummary: {
      [x: string]: string
    }
    actions: string[]
    listItems: string[]
  }

  function extractOffenceCard(html: string): ExpectedOffenceCard {
    const $ = cheerio.load(html)
    const $offenceCard = $('.offence-card')
    const $offenceCardDetails = $offenceCard.find('.offence-card-offence-details')
    const offenceCardCount = removeNewLinesTrim($offenceCardDetails.find('[data-qa=offence-count]').text())
    const offenceCardHeader = removeNewLinesTrim($offenceCardDetails.find('.govuk-heading-s').text())
    const offenceSummary = $offenceCardDetails
      .find('[data-qa=offenceSummaryList]')
      .find('.govuk-summary-list__row')
      .toArray()
      .map(row => {
        const key = removeNewLinesTrim($(row).find('.govuk-summary-list__key').text())
        const value = removeNewLinesTrim($(row).find('.govuk-summary-list__value').text())
        return { [key]: value }
      })
      .reduce((acc, curr) => {
        return { ...acc, ...curr }
      }, {})
    const actions = $offenceCard
      .find('.offence-card-actions')
      .find('.offence-card-actions-list')
      .find('li')
      .toArray()
      .map(actionItem => {
        return removeNewLinesTrim($(actionItem).text())
      })
    const listItems = $offenceCard
      .find('[data-qa=offenceCardList]')
      .find('li')
      .toArray()
      .map(listItem => {
        return removeNewLinesTrim($(listItem).text())
      })

    return {
      offenceCardHeader,
      offenceSummary,
      actions,
      listItems,
      ...(offenceCardCount && { offenceCardCount }),
    }
  }

  function removeNewLinesTrim(value: string): string {
    return value
      .replace(/\r?\n|\r|\n/g, '')
      .trim()
      .replace(/\s{2,}/g, ' ')
  }
})
