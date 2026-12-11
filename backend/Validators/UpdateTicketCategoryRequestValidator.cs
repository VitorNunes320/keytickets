using AppService.DTOs.Tickets;
using FluentValidation;

namespace Validators
{
    public class UpdateTicketCategoryRequestValidator : AbstractValidator<UpdateTicketCategoryRequest>
    {
        public UpdateTicketCategoryRequestValidator()
        {
            RuleFor(x => x.Name).NotEmpty().MinimumLength(2).MaximumLength(80);
            RuleFor(x => x.Description).MaximumLength(255);
        }
    }
}
